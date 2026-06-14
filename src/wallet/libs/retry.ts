export class NonRetryableError extends Error {
  constructor(public cause: unknown) {
        super('non-retryable')
  }
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
type RetryOptions = {
  maxAttempts: number;
  baseMs: number;
  capMs: number;
  factor: number;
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


export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: Partial<RetryOptions> = {},
): Promise<T> {

    const maxAttempts = opts.maxAttempts ?? 5;
    const baseDelayMs = opts.baseMs ?? 10_000;
    const capMs = opts.capMs ?? 30_000;
    const shouldRetry = opts.shouldRetry ?? defaultShouldRetry;

    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {


      try {
      console.log(`Attempts b4 fail: ${attempt}`)
      return fn();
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
        await sleep(delayMs)
      }
      
        console.log(`Loop ${attempt}`)
    }
    throw lastError;
  }
