import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { MpesaCallbackCommand} from '../commands/callback.command';
import { Injectable } from '@nestjs/common';
import { TransactionOrchestrator } from '../wallet.state'
import { randomUUID } from 'node:crypto';
import { WalletUtils, ICallbackMetadata, MCallbackMetadata } from '../dtos/wallet.utils'
import { DepositRepo } from '../infrastructure/repository/deposit.repository';  
import { Inject , OnModuleInit } from '@nestjs/common';
import { KafkaProducerService } from '../../worker/kafka.producer.service';

@Injectable()
export class MpesaCallbackCommandHandler implements 
    CommandHandlerInterface<MpesaCallbackCommand> {

  @Inject()
  kafka: KafkaProducerService;

  @Inject()
   private readonly trxnRepo: DepositRepo;

   @Inject()
  private readonly orchestrator: TransactionOrchestrator;



  constructor(
     ){

      this.trxnRepo = new DepositRepo();
      
      this.orchestrator= new TransactionOrchestrator();

      this.kafka = new KafkaProducerService({
          clientId: 'callback.processor',
          brokers: ['localhost:9092'],
          topic: 'callback.outbox.events',
          retries: 3,
          factor: 2,
          initialRetryTime: 500,
          maxRetryTime: 30000,
          multiplier: 2
    });

    this.kafka.connect();

  }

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

       await this.kafka.send(checkoutRequestID,
                             {
                               "eventType": "ProviderConfirmed",
                               "source"  : "callback",
                               "providerRef" : checkoutRequestID,
                               "idempotencyKey": checkoutRequestID,
                               "payload": JSON.stringify(data)
                             })

       // Emit ProvderConfirmed Event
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
            console.log(`Callback handling : ${message}`)
     }
      
  }
}

