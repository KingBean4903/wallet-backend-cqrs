import { Command } from '../interfaces/wallet.command.interface'; 

type Item = {
  Name: string;
  Value: string | number;
}

type CallbackMetadata = {
    Item: Item[]
}

export class MpesaCallbackCommand implements Command {
  name = 'MpesaCallbackCommand'

  constructor(
    readonly checkoutRequestID: string, 
    readonly merchantRequestID: string, 
    readonly mpesaReceiptNumber: string,
    readonly callbackMetadata?: CallbackMetadata) {}
}
