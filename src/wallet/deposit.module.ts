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

@Module({
  imports: [PrismaModule],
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
