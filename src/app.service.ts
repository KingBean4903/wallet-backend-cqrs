import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { DepositCommandHandler } from './wallet/handlers/deposit.command.handler' 
import { DepositCommand } from './wallet/commands/deposit.command';
import { MpesaCallbackCommand, ICallback } from './wallet/commands/callback.command';
import { CommandBus } from './wallet/infrastructure/deposit.command.bus'
import { Command } from './wallet/interfaces/wallet.command.interface';
import { TransactionOrchestrator, StateMachineEngine} from './wallet/wallet.state';
import {MpesaCallbackCommandHandler } from './wallet/handlers/mpesa.callback.command.handler'
import { PrismaService } from './prisma/prisma.service';
import { DepositRepo } from './wallet/infrastructure/repository/deposit.repository';
import { ProcessorFactory } from './wallet/dtos/wallet.processor.factory';
import {
  DepositProcessor,
  WithdrawalProcessor,
  RefundProcessor,
  TransferProcessor
} from './wallet/interfaces/transaction.processors';
import { RedisService } from './redis/redis.service'
import { KafkaProducerService } from './worker/kafka.producer.service'

import { withRetry } from './wallet/libs/retry'



@Injectable()
export class AppService implements OnModuleInit {

  depositBus: CommandBus;
  depositRepo: DepositRepo;
  prisma: PrismaService;


  @Inject()
  kafka: KafkaProducerService;

  onModuleInit() {
    this.depositBus = new CommandBus();
    this.prisma = new PrismaService();
    this.depositRepo = new DepositRepo(
      this.prisma
    );

    this.kafka = new KafkaProducerService({
          clientId: 'callback.processor',
          brokers: ['localhost:9092'],
          topic: 'callback.outbox.events'
    });
    

    this.depositBus.register(
      new DepositCommandHandler(
        new RedisService(),
        this.kafka,
        this.prisma));

    this.depositBus.register(
      new MpesaCallbackCommandHandler(
      this.depositRepo,
      new TransactionOrchestrator(
        new StateMachineEngine(),
        new ProcessorFactory(
          new DepositProcessor(this.depositRepo),
          new WithdrawalProcessor(),
          new RefundProcessor(),
          new TransferProcessor()
        ),
        this.prisma
      )
    ));

    
  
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
