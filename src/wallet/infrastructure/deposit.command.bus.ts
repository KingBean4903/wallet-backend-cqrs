import { DepositCommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommandHandler } from '../handlers/deposit.command.handler';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable } from '@nestjs/common';

@Injectable()
export class DepositCommandBus {
  
  private handlers = new Map<string, DepositCommandHandlerInterface>();

  register(handler: DepositCommandHandler) {
      this.handlers.set(handler.name, handler);
  }

  async execute(command: DepositCommand) {
     const handler = this.handlers.get(command.name);
     if (!handler) {
       throw new Error(`No handler registered for command ${command.name}`)
     }
     await handler.handle(command);
  }

}
