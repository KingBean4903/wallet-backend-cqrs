import { Controller, Body, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';

import type { ICallback } from './wallet/commands/callback.command';

@Controller('wallet')
export class AppController {

  constructor(private readonly appService: AppService) {}

  @Post('v1/deposit')
  deposit(@Body() payload: any){
    return this.appService.handleDeposit(payload);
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
