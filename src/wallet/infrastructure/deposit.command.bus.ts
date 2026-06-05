import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommandHandler } from '../handlers/deposit.command.handler';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable } from '@nestjs/common';
import { Command } from '../interfaces/wallet.command.interface';

@Injectable()
export class CommandBus {
  
  private handlers = new Map<string, CommandHandlerInterface<Command>>();

  register(handler: CommandHandlerInterface<Command>) {
      this.handlers.set(handler.name, handler);
  }

  async execute(command: Command) {
     const handler = this.handlers.get(command.name);
     if (!handler) {
       throw new Error(`No handler registered for command ${command.name}`)
     }
     await handler.handle(command);
  }

}
