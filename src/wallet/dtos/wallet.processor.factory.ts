import { TransactionType } from '@prisma/client'
import { TransactionProcessor,
        DepositProcessor,
        TransferProcessor,
        RefundProcessor,
        WithdrawalProcessor 
} from '../interfaces/transaction.processors';

export class ProcessorFactory {

depositProcessor: DepositProcessor;
withdrawalProcessor: WithdrawalProcessor;
transferProcessor: TransferProcessor;
  refundProcessor: RefundProcessor;

  constructor() {
    this.depositProcessor = new  DepositProcessor();
    this.withdrawalProcessor = new WithdrawalProcessor();
    this.transferProcessor= new TransferProcessor();
    this.refundProcessor = new RefundProcessor();
  }

  get(type: TransactionType): TransactionProcessor |null {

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
