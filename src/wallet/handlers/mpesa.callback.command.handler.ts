import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable } from '@nestjs/common';
import { TransactionOrchestrator, repo } from '../wallet.state'
import { randomUUID } from 'node:crypto';


@Injectable()
export class MpesaDepositCommandHandler implements 
    CommandHandlerInterface<DepositCommand> {

  constructor(
      private readonly orchestrator: TransactionOrchestrator
  ) {}
    
  name = 'DepositCommand'

  async handle(command: DepositCommand) {
    console.log(command.phoneNumber);

    const trxnId = randomUUID();
    const providerRef = `ws_CO_1007202409152617172396192`

    // REQUEST PROVIDER (MPESA)
    // TRANSACTION STATE = PENDING_PROVIDER
    repo.set(trxnId, {
        state: 'PENDING_PROVIDER',
        id: trxnId,
        amount: 5000
    });

  }
}

