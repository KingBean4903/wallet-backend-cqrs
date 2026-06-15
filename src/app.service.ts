import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { DepositCommandHandler } from './wallet/handlers/deposit.command.handler' 
import { DepositCommand } from './wallet/commands/deposit.command';
import { MpesaCallbackCommand, ICallback } from './wallet/commands/callback.command';
import { CommandBus } from './wallet/infrastructure/deposit.command.bus'
import {MpesaCallbackCommandHandler } from './wallet/handlers/mpesa.callback.command.handler'

import { withRetry } from './wallet/libs/retry'



@Injectable()
export class AppService implements OnModuleInit {


  depositBus: CommandBus = new CommandBus();

  onModuleInit() {
    this.depositBus.register( new DepositCommandHandler());
    this.depositBus.register( new MpesaCallbackCommandHandler());
  }



  // Mpesa Callback Handler
  handleMpesaCallback(payload: ICallback) {
    
    const { stkCallback } = payload.Body;

    const {
        CheckoutRequestID,
        MerchantRequestID,
        CallbackMetadata
    } = stkCallback;


    console.log(`${stkCallback}`)

      
    this.depositBus.execute(new MpesaCallbackCommand(
            CheckoutRequestID,
            MerchantRequestID,
           CallbackMetadata
    ));

  }

  handleDeposit(payload: Omit<DepositCommand, "IdempotencyKey">,
                idempotencyKey: string) {

     const {
       userWalletId, 
       settlementWalletId, 
       externalWalletId,
       phoneNumber, amount,
      
      }  = payload;

      this.depositBus.execute(new DepositCommand(
      phoneNumber,
      userWalletId,
      settlementWalletId,
      externalWalletId,
      amount,
      idempotencyKey))

       }

              
}
