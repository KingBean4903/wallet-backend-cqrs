import  { Module } from '@nestjs/common'
import  { DepositCommand } from './commands/deposit.command';
import { DepositCommandHandler } from './handlers/deposit.command.handler'
import { MpesaCallbackCommandHandler } from 
        './handlers/mpesa.callback.command.handler'
import { CommandBus } from './infrastructure/deposit.command.bus'
import { TransactionOrchestrator, StateMachineEngine } from './wallet.state'


@Module({
  exports: [
    DepositCommand, 
    CommandBus, 
    DepositCommandHandler,
    StateMachineEngine, 
    MpesaCallbackCommandHandler ,
    TransactionOrchestrator
  ],
  providers: [
    DepositCommand, 
    CommandBus,
    MpesaCallbackCommandHandler ,
    StateMachineEngine,
    TransactionOrchestrator,
    DepositCommandHandler
  ]
})
export class DepositModule {}
