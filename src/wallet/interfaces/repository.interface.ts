import { Transaction, TransactionState } from '@prisma/client';
import { TrxnWithParticipants } from '../infrastructure/repository/deposit.repository'
export interface TransactionRepository {

  findById(id: string): Promise<Transaction | null>;

  create(transaction: TrxnWithParticipants): Promise<void>;

  update(transaction: Transaction): Promise<void>;

  updateState(
      id: string, 
      state: TransactionState,
  ): Promise<void>;

  findByProviderRef(
    providerRef: string): Promise<Transaction | null>

  findByIdempotencyKey(
    key: string,
  ): Promise<Transaction | null>
}
