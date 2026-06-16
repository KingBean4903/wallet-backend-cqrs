import { 
  Module, 
  DynamicModule } from '@nestjs/common';
import { KafkaProducerService } from './kafka.producer.service';
import { KAFKA_OPTIONS } from './constants';
import { EventsConsumerHost  } from './callback.consumer.service';
import { KafkaPollingWorker  } from './kafka-polling-worker';
import { PrismaService } from '../prisma/prisma.service';
import { KafkaConsumer } from './kafka.consumer';
import { TransactionOrchestrator, StateMachineEngine } from '../wallet/wallet.state'

import { ProcessorFactory } from '../wallet/dtos/wallet.processor.factory'
import {
  DepositProcessor,
  WithdrawalProcessor,
  TransferProcessor,
  RefundProcessor
} from '../wallet/interfaces/transaction.processors';
import { DepositRepo } from '../wallet/infrastructure/repository/deposit.repository'

interface KafkaRetry {
    retries: number;
    factor:number;
    initialRetryTime: number;
    maxRetryTime: number;
    multiplier: number;
}

export interface KafkaInitOptions {
  topic: string;
  brokers: string[];
  clientId: string;
  retry: KafkaRetry
}

@Module({
})
export class KafkaModule {
  static register(options: KafkaInitOptions): DynamicModule {
      
      return {
          module: KafkaModule,
          providers: [
            {
              provide: KAFKA_OPTIONS,
              useValue: options,
            },
            KafkaProducerService,
            KafkaConsumer,
            StateMachineEngine,
            ProcessorFactory, 
            EventsConsumerHost,
              DepositProcessor,
              WithdrawalProcessor,
              TransferProcessor,
              RefundProcessor,
            TransactionOrchestrator,
            DepositRepo,
            KafkaPollingWorker,
            PrismaService
          ],
          exports: [KafkaProducerService]
      }
  }
}
