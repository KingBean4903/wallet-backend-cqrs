import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { MpesaCallbackCommand} from '../commands/callback.command';
import { Injectable } from '@nestjs/common';
import { TransactionOrchestrator } from '../wallet.state'
import { randomUUID } from 'node:crypto';
import { WalletUtils, ICallbackMetadata, MCallbackMetadata } from '../dtos/wallet.utils'
import { DepositRepo } from '../infrastructure/repository/deposit.repository';  
import { Inject } from '@nestjs/common';

@Injectable()
export class MpesaCallbackCommandHandler implements 
    CommandHandlerInterface<MpesaCallbackCommand> {

  constructor(
    private readonly trxnRepo: DepositRepo,
    private readonly orchestrator: TransactionOrchestrator
  ){}

  name = 'MpesaCallbackCommand';

  async handle(command: MpesaCallbackCommand) {

      const { 
          checkoutRequestID,
          merchantRequestID,
          callbackMetadata
      } = command;

    console.log(`${command}`)

     const metadata: ICallbackMetadata = 
       WalletUtils.extractCallbackMetadata(command);
  
     const processDate = WalletUtils.
       formatProcessDate(metadata.TransactionDate);

     const data: MCallbackMetadata = {
        ...metadata,
        processDate: processDate.toString(),
        checkoutRequestId: checkoutRequestID,
        merchantRequestId: merchantRequestID,
     };

     // save callback
     try {
       await this.trxnRepo.saveCallback(data);

       this.orchestrator.handleEvent(
         { 
                  type: 'PROVIDER_CONFIRMED' , 
                  transactionId: checkoutRequestID,
          }, {}
       ) 
     } catch (error) {
            let message;
            if (error instanceof Error) message = error.message;
            else message = String(error);
            console.log(`${error.message}`)
     }
      
  }
}

