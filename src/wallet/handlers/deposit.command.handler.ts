import { DepositCommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable } from '@nestjs/common';

@Injectable()
export class DepositCommandHandler implements DepositCommandHandlerInterface<DepositCommand> {
    
  name = 'DepositCommand'

  async handle(command: DepositCommand) {
    console.log(command.fromAccount)
  }
}
