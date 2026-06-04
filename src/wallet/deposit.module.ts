import  { Module } from '@nestjs/common'
import  { DepositCommand } from './commands/deposit.command';
import { DepositCommandHandler } from './handlers/deposit.command.handler'
import { DepositCommandBus } from './infrastructure/deposit.command.bus'

@Module({
  exports: [
    DepositCommand, 
    DepositCommandBus, 
    DepositCommandHandler
  ],
  providers: [
    DepositCommand, 
    DepositCommandBus, 
    DepositCommandHandler
  ]
})
export class DepositModule {}
