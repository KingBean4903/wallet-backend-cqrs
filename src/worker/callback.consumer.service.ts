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
import { withRetry } from '../wallet/libs/retry'

interface Response {
  eventType: string;
  source: string;
  idempotencyKey: string;
  providerRef: string;
  id: string;
  aggregateId: string;
}

@Injectable()
export class EventsConsumerHost implements OnModuleInit{

  constructor(
    private kafka: KafkaConsumer,
    private depositRepo: DepositRepo,
    private orchestrator: TransactionOrchestrator
  ) {}

    async onModuleInit() {
        await this.run();
    }

  async run() {
    await this.kafka.connect();
    await this.kafka.subscribe(); 
    this.kafka.consumer.run({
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

              console.log(`Kafka data `, JSON.parse(data.toString()));

                let res = data as Partial<Response>;
                console.log(`Res data `, JSON.stringify(result))
              if (result.eventType === "ProviderConfirmed") {

                console.log(`Calling provider confirmed`)
                if (result.idempotencyKey) {

                     await this.depositRepo.
                     completeMpesaDeposit(result.idempotencyKey);
                }

              } else if(result.eventType === "CallbackOutboxEvent") {
                  
                    await this.depositRepo.
                      saveCallback(result);
              }
            }
        }
    });

  }


}
