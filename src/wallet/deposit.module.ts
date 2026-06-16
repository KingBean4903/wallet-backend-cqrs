import  { Module } from '@nestjs/common'
import  { DepositCommand } from './commands/deposit.command';
import { DepositCommandHandler } from './handlers/deposit.command.handler'
import { MpesaCallbackCommandHandler } from 
        './handlers/mpesa.callback.command.handler'
import { CommandBus } from './infrastructure/deposit.command.bus'
import { TransactionOrchestrator, StateMachineEngine } from './wallet.state'
import { DepositRepo } from './infrastructure/repository/deposit.repository'
import { PrismaModule } from '../prisma/prisma.module' 
import { PrismaService } from '../prisma/prisma.service';
import { ProcessorFactory } from './dtos/wallet.processor.factory'
import {
  DepositProcessor,
  WithdrawalProcessor,
  TransferProcessor,
  RefundProcessor
} from './interfaces/transaction.processors';
import { KafkaProducerService } from '../worker/kafka.producer.service'
import { KafkaModule } from '../worker/kafka.module';

@Module({
  imports: [
    PrismaModule,
    KafkaModule.register({
        topic: 'callback.outbox.events',
        clientId: 'callback.processor',
        brokers:  ['localhost:9092'],
         retry: {
            retries: 3,
            factor: 2,
            initialRetryTime: 500,
            maxRetryTime: 30000,
            multiplier: 2
        }

    }),
  ],
  exports: [
    DepositCommand, 
    CommandBus, 
    PrismaService,
    DepositCommandHandler,
    DepositRepo,
    ProcessorFactory,
    StateMachineEngine, 
    MpesaCallbackCommandHandler ,
    TransactionOrchestrator,
    DepositProcessor,
    WithdrawalProcessor,
    TransferProcessor,
    RefundProcessor
  ],
  providers: [
    DepositCommand, 
    CommandBus,
    ProcessorFactory,
    DepositRepo,
    PrismaService,
    MpesaCallbackCommandHandler ,
    StateMachineEngine,
    TransactionOrchestrator,
    DepositCommandHandler,
    DepositProcessor,
    WithdrawalProcessor,
    TransferProcessor,
    RefundProcessor
  ]
})
export class DepositModule {}
