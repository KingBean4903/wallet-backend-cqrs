import { Transaction } from '@prisma/client'

export interface TransactionProcessor {

  reserveFunds(txn: Transaction): Promise<void>;
  callProvider(txn: Transaction): Promise<void>;
  postLedger(txn: Transaction): Promise<void>;
  complete(txn: Transaction): Promise<void>;

}

export class DepositProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}

export class WithdrawalProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}

export class TransferProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}

export class RefundProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}
