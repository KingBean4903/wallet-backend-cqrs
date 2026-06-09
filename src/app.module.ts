import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DepositModule } from './wallet/deposit.module';
import { PrismaModule } from './prisma/prisma.module' 
import { ConfigModule } from '@nestjs/config'
import {  KafkaModule } from './worker/kafka.module';

@Module({
  imports: [
    PrismaModule,
    DepositModule, 
    ConfigModule.forRoot({
        isGlobal: true
    }),
    KafkaModule.register({
        topic: 'callback.outbox.events',
        clientId: 'callback.processor',
        brokers:  ['localhost:9092']
    })
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
