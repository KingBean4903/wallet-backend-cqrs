export class NonRetryableError extends Error {
  constructor(public cause: unknown) {
        super('non-retryable')
  }
}


type RetryOptions = {
  maxAttempts: number;
  baseMs: number;
  capMs: number;
  signal: AbortSignal;
  factor: number;
  deadlineMs: number;
  error: unknown;
  shouldRetry: (err: unknown) => boolean;
}

const retryAfterMs = (err: unknown): number | null => {
    const header = (err as { retryAfter?: string }).retryAfter;
    if (!header) return null;
    const seconds = Number(header);
    if (Number.isFinite(seconds)) return seconds * 1000;
    const date = Date.parse(header);
    return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {

  return new Promise((resolve, reject) => {

      if (signal?.aborted) return reject(signal.reason);

      const timer = setTimeout(() => {
          signal?.removeEventListener("abort", onAbort);
          resolve();
      }, ms)

      const onAbort = () => {
            clearTimeout(timer);
            reject(signal!.reason);
      };

      signal?.addEventListener("abort", onAbort, { once: true })
  })
}


const defaultShouldRetry = (err: unknown): boolean => {
  
    if (err instanceof NonRetryableError) return false;
    const code = (err as {code? : string})?.code;

    console.log(`Error code ${code}`)
    if (code && ["ECONNRESET","ECONNREFUSED","ETIMEDOUT","EAI_AGAIN"]
        .includes(code)) return true;

    const status = (err as {status?:number})?.status;
    if (status && [408, 429, 500, 502, 503, 504].includes(status)) return true;
    return false;
}

type Attempt = {
      attempt: number;
      signal: AbortSignal;
}


export async function withRetry<T>(
  fn: (a: Attempt) => Promise<T>,
  opts: Partial<RetryOptions> = {},
): Promise<T> {

    const maxAttempts = opts.maxAttempts ?? 5;
    const baseDelayMs = opts.baseMs ?? 10_000;
    const capMs = opts.capMs ?? 30_000;
    const shouldRetry = opts.shouldRetry ?? defaultShouldRetry;

     const deadline = opts.deadlineMs
              ? AbortSignal.timeout(opts.deadlineMs)
              : null;

      const signal: AbortSignal = deadline && opts.signal
                    ? AbortSignal.any([opts.signal, deadline])
                    : (deadline ?? opts.signal ?? new AbortController().signal);


    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      
      if (signal.aborted) throw signal.reason;

      try {
      return await fn({ attempt, signal});
      } catch(error) {
         lastError = error;
         if (attempt === maxAttempts) break;
         if (!shouldRetry(error)) throw error;

        console.log(`Attempts: at fail ${attempt}`)

        const expo = Math.min(capMs, baseDelayMs * 2 ** (attempt - 1));
        const jittered = Math.random() * expo;
        const hint = retryAfterMs(error);
        const delayMs = hint !== null ? Math.max(jittered, hint)  : jittered;

        console.log(`Sleeping`)
        await sleep(delayMs, signal)
      }
      
        console.log(`Loop ${attempt}`)
    }
    throw lastError;
}
