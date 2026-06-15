import { Prisma,
  PrismaClient, OutboxStatus, ParticipantRole,
  Transaction, TransactionType, TransactionParticipant,
  TransactionState } from '@prisma/client';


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

type Attempt = {
      attempt: number;
      signal: AbortSignal;
}

const defaultShouldRetry = (error : unknown): boolean => {

  const code = (error as {  code? : string })?.code;

  if (code && 
      [
      "P2002", 
      "P2003", 
      "P2004", 
      "P2011", "P2002", "P2003"].includes(code)) return false;

  return true;
}

export async function withDBRetry<T>(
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
        const delayMs =  jittered;

        console.log(`Sleeping`)
        await sleep(delayMs, signal)
      }
      
        console.log(`Loop ${attempt}`)
    }
    throw lastError;
}
