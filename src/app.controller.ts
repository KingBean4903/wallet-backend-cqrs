import { Controller, 
  Body, UseGuards,
  Get, Headers , Post } from '@nestjs/common';
import { AppService } from './app.service';

import type { ICallback } from './wallet/commands/callback.command';
import { DepositCommand } from './wallet/commands/deposit.command';

import { CallbackGuard } from './guards/callback.guard';


@Controller('wallet')
export class AppController {

  constructor(private readonly appService: AppService) {}

  @Post('/deposit')
  deposit(@Body() payload: Omit<DepositCommand, "IdempotencyKey">, 
          @Headers('Idempotency-Key') idempotencyKey: string ){

    return this.appService.handleDeposit(payload, 
                                         idempotencyKey);
  }

  @Post('v1/mpesa/callback')
  @UseGuards(CallbackGuard)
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
