import { Controller, Body, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';


@Controller()
export class AppController {

  constructor(private readonly appService: AppService) {}

  @Post()
  deposit(@Body() payload: any){
    return this.appService.handleDeposit(payload);
  }
}
