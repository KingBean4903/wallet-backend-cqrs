import { 
    Injectable,
    OnApplicationBootstrap,
    OnApplicationShutdown, OnModuleInit
} from '@nestjs/common';

import type { EachMessagePayload, Consumer } from 'kafkajs';
import { join } from 'path';
import { Worker } from 'worker_threads';
import { KafkaConsumer } from './kafka.consumer';
import { TransactionOrchestrator, StateMachineEngine } from '../wallet/wallet.state'
import { DepositRepo } from '../wallet/infrastructure/repository/deposit.repository'

@Injectable()
export class EventsConsumerHost implements OnModuleInit {

  constructor(
    private consumer: KafkaConsumer,
    private depositRepo: DepositRepo,
    private orchestrator: TransactionOrchestrator
  ) {}

async onModuleInit() {

      this.run()
  }

  async run() {
    await this.consumer.connect();
    await this.consumer.subscribe(); 
    this.consumer.consumer.run({
        eachMessage: async(messagePayload: EachMessagePayload) => {
            
            const { 
              topic,
              message, 
              partition
            } = messagePayload;


            // Settlement Debit
            // User Credit
            // Transaction (COMPLETED0
            // WalletCreditd Outbox Event
            //
            console.log(`Consumer running`)
            const data = message.value ?? null;
            
            if (data !== null) {
              const result: Record<string, string> = 
                JSON.parse(data.toString());

              console.log('Kafka Consumer' , result.aggregateId);

              await this.depositRepo.
                completeMpesaDeposit(result.aggregateId);

           // Call orchestrator
          /*this.orchestrator.handleEvent({
                type: 'LEDGER_POSTED',
                transactionId: result.aggregateId
            }, {}) */

            }
     

        }
    });

  }


}
