import { Inject,
    Injectable,
    OnApplicationBootstrap,
    OnApplicationShutdown, OnModuleInit
} from '@nestjs/common';
import type { Producer,
  Message, ProducerBatch,
  TopicMessages } from 'kafkajs';
import type { EachMessagePayload, Consumer } from 'kafkajs';
import { join } from 'path';
import { Worker } from 'worker_threads';
import { KafkaConsumer } from './kafka.consumer';
import { TransactionOrchestrator, StateMachineEngine } from '../wallet/wallet.state'
import { DepositRepo } from '../wallet/infrastructure/repository/deposit.repository'
import { withRetry } from '../wallet/libs/retry'
import { KafkaProducerService } from './kafka.producer.service';

interface Response {
  eventType: string;
  source: string;
  idempotencyKey: string;
  providerRef: string;
  id: string;
  aggregateId: string;
}

@Injectable()
export class EventsConsumerHost implements OnModuleInit {

  @Inject()
  producer: KafkaProducerService;

  constructor(
    private kafka: KafkaConsumer,
    private depositRepo: DepositRepo,
    private orchestrator: TransactionOrchestrator
  ) {
      this.producer = new KafkaProducerService({
        clientId: process.env.KAFKA_DLQ_CLIENT_ID as string,
        brokers: [process.env.KAFKA_BROKERS as string],
        topic: process.env.DLQ_TOPIC as string,
        retries: 3,
        factor: 2,
        initialRetryTime: 500,
        maxRetryTime: 30000,
        multiplier: 2
      })
  }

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


            const data = message.value ?? null;
            
         if (data) {

              const result: Record<string, string> = 
                JSON.parse(data.toString());

              if (result.eventType === "ProviderConfirmed") {
                     await this.completeMpesaDeposit(result, topic, message);
              } else if(result.eventType === "CallbackOutboxEvent") {
                    await this.saveCallback(result, topic, message);
              }
            }
        }
    });

  }


  async saveCallback(result: Record<string, string>, topic: string,
                             kmessage:Message) {

          try {
            this.depositRepo.saveCallback(result)
          } catch(err) {

            let message;
            if (err instanceof Error) message = err.message
            else message = String(err)


            try {
                
              await this.producer.sendDLQ({
                    key: result.idempotencyKey,
                    value: result,
                    error: message,
                    message: kmessage,
                    topic: topic,
                    partition: String(kmessage.partition)
                })
            } catch(err) {
                  throw err; 
          }

        }

}

  async completeMpesaDeposit(result: Record<string, string>, topic: string,
                             kmessage:Message) {

          try {
            this.depositRepo.completeMpesaDeposit(result)
          } catch(err) {

            let message;
            if (err instanceof Error) message = err.message
            else message = String(err)


            try {
                
              await this.producer.sendDLQ({
                    key: result.idempotencyKey,
                    value: result,
                    error: message,
                    message: kmessage,
                    topic: topic,
                    partition: String(kmessage.partition)
                })
            } catch(err) {
                  throw err; 
          }

        }

}


}
