import { Injectable, OnModuleInit } from '@nestjs/common';
import { DepositCommandHandler } from './wallet/handlers/deposit.command.handler' 
import { DepositCommand } from './wallet/commands/deposit.command';
import { CommandBus } from './wallet/infrastructure/deposit.command.bus'
import { Command } from './wallet/interfaces/wallet.command.interface';
import { TransactionOrchestrator, StateMachineEngine} from './wallet/wallet.state';
import {MpesaCallbackCommandHandler } from './wallet/handlers/mpesa.callback.command.handler'
import { PrismaService } from './prisma/prisma.service'
@Injectable()
export class AppService implements OnModuleInit {

  depositBus: CommandBus;

  onModuleInit() {
    this.depositBus = new CommandBus();

    this.depositBus.register(new DepositCommandHandler(
      new PrismaService(),
      new TransactionOrchestrator(
        new StateMachineEngine(),
        new PrismaService(),
      )));

    this.depositBus.register(new MpesaCallbackCommandHandler(
      new TransactionOrchestrator(
        new StateMachineEngine(),
        new PrismaService(),
      )));
  
  }

  // Mpesa Callback Handler
  handleMpesaCallback(payload: Record<string, string>) {

  }

  handleDeposit(payload: any) {
     const {
       fromAccountId, 
       toAccount,
       phoneNumber, amount, channel
      }  = payload;

      this.depositBus.execute(new DepositCommand(
      phoneNumber, amount ))
  }
}
