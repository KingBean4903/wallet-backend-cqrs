import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DepositModule } from './wallet/deposit.module';

@Module({
  imports: [DepositModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
