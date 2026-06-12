import { Prisma,
  PrismaClient, OutboxStatus, ParticipantRole,
  Transaction, TransactionType, TransactionParticipant,
  TransactionState } from '@prisma/client';

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

type RetryOptions =  {
  maxAttempts: number;
  baseMs: number;
  capMs: number;
}

const shouldRetry = (error : unknown): boolean => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return false;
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
  fn: () => Promise<T>,
  opts: Partial<RetryOptions>,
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
         if (!shouldRetry(error)) throw error;

        console.log(`Attempts: at fail ${attempt}`)

        const expo = Math.min(capMs, baseDelayMs * 2 ** (attempt - 1));
        const jittered = Math.random() * expo;

        console.log(`Sleeping`)
        await sleep(jittered)
      }
      
        console.log(`Loop ${attempt}`)
    }


    throw lastError;

  }
