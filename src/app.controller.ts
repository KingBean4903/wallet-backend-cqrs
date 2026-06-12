import { Controller, Body,
  Get, Headers , Post } from '@nestjs/common';
import { AppService } from './app.service';

import type { ICallback } from './wallet/commands/callback.command';
import { DepositCommand } from './wallet/commands/deposit.command';

@Controller('wallet')
export class AppController {

  constructor(private readonly appService: AppService) {}

  @Post('v1/deposit')
  deposit(@Body() payload: Omit<DepositCommand, "IdempotencyKey">, 
          @Headers('Idempotency-Key') idempotencyKey: string ){


    return this.appService.handleDeposit(payload, 
                                         idempotencyKey);
  }

  @Post('v1/mpesa/callback')
  mpesaCallback(@Body() payload: ICallback) { 
     this.appService.handleMpesaCallback(payload)
  }

  @Post('v1/payment')
  payment() {}

  @Post('v1/withdraw')
  withdraw() {}

  @Post('v1/transfer')
  transfer() {}
}
