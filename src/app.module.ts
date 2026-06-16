import { Module, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DepositModule } from './wallet/deposit.module';
import { PrismaModule } from './prisma/prisma.module' 
import { ConfigModule } from '@nestjs/config'
import {  KafkaModule } from './worker/kafka.module';
import { CacheModule } from '@nestjs/cache-manager';
import { RedisModule } from './redis/redis.module';
import { ScheduleModule } from '@nestjs/schedule'
import { CallbackGuard } from './guards/callback.guard';

@Module({
  imports: [
    CacheModule.register(),
    PrismaModule,
    ScheduleModule.forRoot(),
    DepositModule, 
    RedisModule,
    ConfigModule.forRoot({
        isGlobal: true
    }),
    KafkaModule.register({
        topic: 'callback.outbox.events',
        clientId: 'callback.processor',
        brokers:  ['localhost:9092'],
        retry: {
            retries: 3,
            factor: 2,
            initialRetryTime: 500,
            maxRetryTime: 30000,
            multiplier: 2
        }
    })
  ],
  controllers: [AppController],
  providers: [AppService,  CallbackGuard],
})
export class AppModule  { }
