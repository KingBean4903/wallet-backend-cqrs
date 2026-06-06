import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { MpesaCallbackCommand} from '../commands/callback.command';
import { Injectable } from '@nestjs/common';
import { TransactionOrchestrator } from '../wallet.state'
import { randomUUID } from 'node:crypto';
import { WalletUtils, ICallbackMetadata } from '../dtos/wallet.utils'

@Injectable()
export class MpesaCallbackCommandHandler implements 
    CommandHandlerInterface<MpesaCallbackCommand> {

  constructor(
      private readonly orchestrator: TransactionOrchestrator
  ) {}
    
  name = 'MpesaCallbackCommand';

  async handle(command: MpesaCallbackCommand) {

      const { 
          checkoutRequestID,
          merchantRequestID,
          mpesaReceiptNumber,
          callbackMetadata
      } = command;
      
     const metadata: ICallbackMetadata = 
       WalletUtils.extractCallbackMetadata(command);
  
     const processDate = WalletUtils.
       formatProcessDate(metadata.TransactionDate);

     this.orchestrator.handleEvent(
       { type: 'PROVIDER_CONFIRMED' , 
                transactionId: checkoutRequestID 
        }, {}
     ) 
      
  }
}

