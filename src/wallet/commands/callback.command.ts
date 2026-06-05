import { Command } from '../interfaces/wallet.command.interface'; 

export class MpesaCallbackCommand implements Command {
  name = 'MpesaCallbackCommand'

  constructor(
    readonly checkoutRequestID: string, 
    readonly merchantRequestID: string, 
    readonly mpesaRecieptNumber: string,
    readonly phoneNumber: string) {}
}
