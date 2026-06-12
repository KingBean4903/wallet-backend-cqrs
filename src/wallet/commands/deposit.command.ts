import { Command } from '../interfaces/wallet.command.interface'; 

export class DepositCommand implements Command {
  name = 'DepositCommand'

  constructor(
    readonly phoneNumber: string,
    readonly userWalletId: string,
    readonly settlementWalletId: string,
    readonly externalWalletId: string,
    readonly amount: string,
    readonly idempotencyKey: string) {}
}
