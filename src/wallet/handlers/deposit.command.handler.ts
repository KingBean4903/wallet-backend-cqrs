import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable, Inject } from '@nestjs/common';
import { TransactionOrchestrator } from '../wallet.state'
import { randomUUID } from 'node:crypto';
import { WalletUtils, DepositResult,
  MPESA_KEYS , AuthResponse,
  TRANSACTION_TYPE } from '../dtos/wallet.utils'
import { PrismaService } from '../../prisma/prisma.service'
import { 
  ParticipantRole, TransactionState,
  Currency,
  TransactionType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
import { withRetry } from '../libs/retry';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { RedisService } from '../../redis/redis.service'
import { Cron } from '@nestjs/schedule';

import { KafkaProducerService } from '../../worker/kafka.producer.service';

type PendingTRXN = {
  providerRef : string | null;
  id: string;
  idempotencyKey: string;
}

type QueryTRXNResult = {
  ResponseCode: string;
  ResponseDescription: string;
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: string;
  RequestDesc: string;
}

@Injectable()
export class DepositCommandHandler implements 
        CommandHandlerInterface<DepositCommand> {
    
  name = 'DepositCommand';

    @Inject()
    private redis: RedisService;

    @Inject()
    private readonly kafka: KafkaProducerService;
    
    @Inject()
    private readonly prisma: PrismaService;


  constructor() {
    this.redis = new RedisService();
    this.prisma = new PrismaService();
  }
    

  // Cronjob to cleanup TRXN : PENDING_PROVIDER
  @Cron('*/5 * * * *')
  async handlePendigTrxn() {


        const pTxns = await this.prisma.transaction.findMany({
                  where: { 
                        state: TransactionState.PENDING_PROVIDER,
                        createdAt: {
                            lte: new Date()
                        }
                  },
                  select : {
                    providerRef: true,
                    idempotencyKey: true,
                    id: true,
                  }, 
                  take: 5
        });

      for (let x of pTxns) {

          console.log(`Cron job trxn ${JSON.stringify(x.providerRef)}`)
          
          await this.qPendingMpesa(x)
          
      }
  }

  // Query MPESA API trx status
  async qPendingMpesa(trxn: Partial<PendingTRXN>) {


      if (trxn.providerRef) {

      const timestamp = WalletUtils.formatTz();
      const password_encoded = WalletUtils.encodePasskey(timestamp);
      const access_token = await this.getAccessToken();

      console.log(`Access token ${access_token}`)

      const mHeaders = new Headers();
      mHeaders.append("Authorization", `Bearer ${access_token}`);
      mHeaders.append("Content-Type", "application/json");


        console.log(`ProvierRef not null ${JSON.stringify(trxn.providerRef)}`)

        const body = {
            "BusinessShortCode": "174379",
            "Password": password_encoded,
            "Timestamp": timestamp,
            "CheckoutRequestID": `${trxn.providerRef}`
        }

          const data = await withRetry<QueryTRXNResult>(async () => {
            const url = process.env.MPESA_TRXN_STATUS_QUERY_URL as string;

            const response = await fetch(url, {
                method: 'POST',
                body: JSON.stringify(body),
                headers: mHeaders
            })

            const data = await response.json();

            if (!response.ok) {
                  if (data["errorCode"] === "404.001.03") {
                      throw new Error(data["errorMessage"])
                  }
            }

            console.log(`Checking request : ${JSON.stringify(data)}`)
            return data;

          }, {})
  
          if (data.ResultCode !== "0") {
            this.cleanup(data)
          } else {
            // Emit kafka callback event
            console.log(`Cleanup kafka event ${data.CheckoutRequestID}`)
            this.kafka.send(data.CheckoutRequestID, {
              "eventType": "ProviderConfirmed",
              "source" : "reconciliation",
              "idempotencyKey": data.CheckoutRequestID,
              "providerRef": data.CheckoutRequestID
            })
          }
  
      }
  }


  // Cleanup incomplete Trxns
  async cleanup(data: QueryTRXNResult) {

    await this.prisma.$transaction(async (tx) => {

       const trxn = await tx.transaction.findFirst({
                where: { providerRef: data.CheckoutRequestID },
                select: { id: true }
        })

        if (trxn) {

        await tx.transaction.update({ 
            where: { id : trxn.id },
            data: {
                    state: TransactionState.CANCELLED
                }
        })
        }

    })
      
     
  }


  async handle(command: DepositCommand) {

    const key = process.env.MPESA_ACCESS_KEY as string;

    await this.createTrxn(command);

    const timestamp = WalletUtils.formatTz();
    const { 
      amount,
      phoneNumber, 
      userWalletId, 
      settlementWalletId, 
      externalWalletId,
      idempotencyKey
    } = command;

    const access_token = await this.getAccessToken();

    // access_token request
        const password_encoded = WalletUtils.encodePasskey(timestamp);

        const mHeaders = new Headers();
        mHeaders.append("Authorization", `Bearer ${access_token}`);
        mHeaders.append("Content-Type", "application/json")
      
          const body: Record<MPESA_KEYS, string> = { 
          "Password": password_encoded,
          "BusinessShortCode": "174379",
          "Timestamp": timestamp,
          "Amount": amount, 
          "PartyA": phoneNumber,
          "PartyB": process.env.MPESA_SHORTCODE as string,
          "TransactionType": TRANSACTION_TYPE,
          "PhoneNumber": phoneNumber, 
          "TransactionDesc": "Test",
          "AccountReference": "Test",
          "CallBackURL" : process.env.MPESA_CALLBACK_URL as string 
      }


        let data = await withRetry<DepositResult>(async () => {

          const url = process.env.MPESA_STK_URL as string;

          const response = await fetch(url, {
              method: 'POST',
              body: JSON.stringify(body),
              headers: mHeaders
          })

          const data = await response.json();

          return data;

        }, {
              
        })

        this.handlePaymentResponse(data, idempotencyKey);
  }

  // Check if KEY is in redis
  async ifExists(): Promise<boolean> { 
        let isFalse = false;
        const key = process.env.MPESA_ACCESS_TOKEN_KEY as string;
        try {
               isFalse = (await this.redis.exists(key)) == 1
               return isFalse;
        } catch(err: unknown) {
              return isFalse;
        }
        return isFalse;
  }

  // Check access_token in redis
  async getAccessToken() {
    
    let access_token: string;

    const key = process.env.MPESA_ACCESS_TOKEN_KEY as string;
    
    if(await this.ifExists()) {
      access_token = await this.redis.get(key) ?? '';
    } else {
      const result = await this.authenticate();

      await this.redis.set(key, 
                           result.access_token, 
                           Number(result.expires_in));
      access_token = result.access_token;
    }
  
    return access_token;

  }

  // Create Trxn
  async createTrxn(command: DepositCommand) {

    const {
          idempotencyKey,
          externalWalletId,
          settlementWalletId,
          userWalletId,
          amount
    } = command;
    
    // Create transaction 
    //
    try {
      await this.prisma.transaction.create({
            data: {
              type: TransactionType.DEPOSIT,
              amount: BigInt(amount), 
              idempotencyKey: idempotencyKey,
              participants: {
                create: [
                  {
                      role: ParticipantRole.external_provider,
                      walletId: externalWalletId 
                  },
                  {
                      role:ParticipantRole.settlement,
                      walletId: settlementWalletId
                  },
                  {
                      role: ParticipantRole.destination,
                      walletId: userWalletId 
                  }
                ]
              },
              state: 'PENDING_PROVIDER',
              currency: Currency.KES,
            }
        })
    } catch (error) {
        let message;
        if (error instanceof Error) message = error.message;
        else message = String(error);
        console.log(message)

        throw new Error(`Transaction exists`)
    }
  }

      // Process MPESA response
  async handlePaymentResponse(payload: DepositResult, 
                              idempotencyKey: string) {

    const { 
      CheckoutRequestID, 
      ResponseCode, 
      CustomerMessage } = payload;

    if (ResponseCode !== "0") {
          throw new Error(`${CustomerMessage}`)
    } 
    
    // Create transaction 
    await this.prisma.transaction.update({
          where: { idempotencyKey: idempotencyKey },
          data: {
            providerRef: CheckoutRequestID,
          }
      })
  }


    async authenticate() {

        return withRetry<AuthResponse>(async () => {

        const encoded = WalletUtils.encodeCredentials();

        const params = new URLSearchParams();
        params.append("grant_type", "client_credentials");

        const url = `${process.env.MPESA_AUTH_URL}?${params}`;
        
            const response = await fetch(url, {
              method: 'GET',
              headers: {
                  "Authorization": `Basic ${encoded}`
              }
            });

            if (!response.ok) {
                  throw new Error(`Mpesa Authentication error`)
            }

            const result: AuthResponse = await response.json();
            console.log(`Auth result ${JSON.stringify(result)}`)
            return result;
        }, {})


  }
}
