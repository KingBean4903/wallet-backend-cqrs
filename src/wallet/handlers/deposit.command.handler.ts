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
  ParticipantRole,
  Currency,
  TransactionType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
import { withRetry } from '../libs/retry';
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import { RedisService } from '../../redis/redis.service'

@Injectable()
export class DepositCommandHandler implements 
        CommandHandlerInterface<DepositCommand> {
      

  constructor(
    private redis: RedisService,
    private readonly prisma: PrismaService) {}
    
  name = 'DepositCommand'

  async handle(command: DepositCommand) {

    const key = process.env.MPESA_ACCESS_KEY as string;

    await this.createTrxn(command);

    let access_token: string | null | undefined;

    const timestamp = WalletUtils.formatTz();
    const { 
      amount,
      phoneNumber, 
      userWalletId, 
      settlementWalletId, 
      externalWalletId,
      idempotencyKey
    } = command;

      if (await this.redis.get(key) !== null)
      {
          access_token = await this.redis.get(key) ?? null;
      } else {
          const result = await this.authenticate() ?? null;
            
        if (result) {
        await this.redis.set(key, 
                             result.access_token,  
                             Number(result.expires_in))
          }
      }

    // access_token request

    if (access_token) {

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

        console.log(JSON.stringify(body))


        let data = await withRetry<DepositResult>(async () => {

          const url = process.env.MPESA_STK_URL as string;

          const response = await fetch(url, {
              method: 'POST',
              body: JSON.stringify(body),
              headers: mHeaders
          })

          const data = await response.json();

          return data;

        }, {})

        this.handlePaymentResponse(data, idempotencyKey);
    }
    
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


    async authenticate(): Promise<AuthResponse | undefined> {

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

            const result: AuthResponse = await response.json();
            console.log(`Auth result ${JSON.stringify(result)}`)
            return result;
        }, {})


  }
}
