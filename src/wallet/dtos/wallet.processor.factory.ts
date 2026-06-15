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

    @Inject()
    private readonly depositProcessor: DepositProcessor;

    @Inject()
    private readonly withdrawalProcessor: WithdrawalProcessor;
    
    @Inject()
    private readonly refundProcessor: RefundProcessor;

    @Inject()
    private readonly transferProcessor: TransferProcessor;

  constructor(
        ) {
  this.depositProcessor = new DepositProcessor();
        this.withdrawalProcessor = new WithdrawalProcessor();
        this.refundProcessor= new RefundProcessor();
        this.transferProcessor= new TransferProcessor();

        }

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
