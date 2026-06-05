import { Command } from '../interfaces/wallet.command.interface'; 

export class DepositCommand implements Command {
  name = 'DepositCommand'

  constructor(
    readonly phoneNumber: string,
    readonly amount: string) {}
}
