import { Transaction } from '@prisma/client'
import  { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service'
import { DepositRepo, TrxnWithParticipants } from '../infrastructure/repository/deposit.repository';

export interface TransactionProcessor {

  reserveFunds(txn: Transaction): Promise<void>;
  callProvider(txn: Transaction): Promise<void>;
  postLedger(txn: Transaction | TrxnWithParticipants ): Promise<void>;
  complete(txn: Transaction): Promise<void>;

}

@Injectable()
export class DepositProcessor implements 
  TransactionProcessor {

    @Inject()
  private readonly depositRepo: DepositRepo

  constructor(
  ){
        this.depositRepo = new DepositRepo();
  }
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: TrxnWithParticipants) : Promise<void> {
       this.depositRepo.create(txn)
    }
    async complete(txn: Transaction): Promise<void> {}
}


@Injectable()
export class WithdrawalProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}

@Injectable()
export class TransferProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}


@Injectable()
export class RefundProcessor implements 
  TransactionProcessor {
  
    async reserveFunds(txn: Transaction): Promise<void> {}
    async callProvider(txn: Transaction): Promise<void> {}
    async postLedger(txn: Transaction): Promise<void> {}
    async complete(txn: Transaction): Promise<void> {}
}
