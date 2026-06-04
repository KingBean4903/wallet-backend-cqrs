import { Injectable, OnModuleInit } from '@nestjs/common';
import { DepositCommandHandler } from './wallet/handlers/deposit.command.handler' 
import { DepositCommand } from './wallet/commands/deposit.command';
import { DepositCommandBus } from './wallet/infrastructure/deposit.command.bus'

@Injectable()
export class AppService implements OnModuleInit {

  depositBus: DepositCommandBus;

  onModuleInit() {
    this.depositBus = new DepositCommandBus();
    this.depositBus.register(new DepositCommandHandler())
  }

  handleDeposit(payload: any) {
     const {
       fromAccountId, 
       toAccount,
       phoneNumber, amount, channel
      }  = payload;

      this.depositBus.execute(new DepositCommand(
      fromAccountId, toAccount, phoneNumber, amount, channel))
  }
}
