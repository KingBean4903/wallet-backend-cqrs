import { TransactionType } from '@prisma/client'
import { TransactionProcessor,
        DepositProcessor,
        TransferProcessor,
        RefundProcessor,
        WithdrawalProcessor 
} from '../interfaces/transaction.processors';
import { Injectable, Inject } from '@nestjs/common';

@Injectable()
export class ProcessorFactory {

  constructor(
    private readonly depositProcessor: DepositProcessor,
    private readonly withdrawalProcessor: WithdrawalProcessor,
    private readonly refundProcessor: RefundProcessor,
    private readonly transferProcessor: TransferProcessor
  ) {}

  get(type: TransactionType): TransactionProcessor | null {

        switch(type) {
          case TransactionType.DEPOSIT:
              return this.depositProcessor;
          case TransactionType.WITHDRAWAL:
              return this.withdrawalProcessor;
          case TransactionType.TRANSFER:
              return this.transferProcessor;
          case TransactionType.REVERSAL:
              return this.refundProcessor;
          default:
              return null
        }
  }
}
