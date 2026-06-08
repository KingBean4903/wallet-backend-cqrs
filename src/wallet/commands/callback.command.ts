import { Command } from '../interfaces/wallet.command.interface'; 
import { STKCallback } from '../dtos/wallet.utils'

interface Item  {
  Name: string;
  Value: string | number;
}

interface CallbackMetadata  {
    Item: Item[]
}

interface IStkCallback {
  stkCallback: STKCallback
}


export interface ICallback {
  Body: IStkCallback
}



export class MpesaCallbackCommand implements Command {
  name = 'MpesaCallbackCommand'

  constructor(
    readonly checkoutRequestID: string, 
    readonly merchantRequestID: string, 
    readonly callbackMetadata?: CallbackMetadata) {}
}
