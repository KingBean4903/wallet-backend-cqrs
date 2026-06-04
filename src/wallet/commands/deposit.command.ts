import { Command } from '../interfaces/wallet.command.interface'; 

export class DepositCommand implements Command {
  name = 'DepositCommand'

  constructor(
    readonly fromAccount: string, 
    readonly toAccount: string, 
    readonly phoneNumber: string,
    readonly amount: string,
    readonly channel: string) {}
}
