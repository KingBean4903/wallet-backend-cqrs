import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DepositModule } from './wallet/deposit.module';
import { PrismaModule } from './prisma/prisma.module' 
import { ConfigModule } from '@nestjs/config'

@Module({
  imports: [
    PrismaModule,
    DepositModule, 
    ConfigModule.forRoot({
        isGlobal: true
    })
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
