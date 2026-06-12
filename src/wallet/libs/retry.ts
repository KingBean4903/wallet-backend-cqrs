
async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
type RetryOptions = {
  maxAttempts: number;
  baseMs: number;
  capMs: number;
  factor: number;
}

const retryAfterMs = (err: unknown): number | null => {
    const header = (err as { retryAfter?: string }).retryAfter;
    if (!header) return null;
    const seconds = Number(header);
    if (Number.isFinite(seconds)) return seconds * 1000;
    const date = Date.parse(header);
    return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null;
}


export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: Partial<RetryOptions> = {},
): Promise<T> {

    const maxAttempts = opts.maxAttempts ?? 5;
    const baseDelayMs = opts.baseMs ?? 10_000;
    const capMs = opts.capMs ?? 30_000;

    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {


      try {

      console.log(`Attempts b4 fail: ${attempt}`)
          return fn();
      } catch(error) {
         lastError = error;
         if (attempt === maxAttempts) break;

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
