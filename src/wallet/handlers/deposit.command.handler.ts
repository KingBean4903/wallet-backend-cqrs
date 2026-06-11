import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable, Inject } from '@nestjs/common';
import { TransactionOrchestrator } from '../wallet.state'
import { randomUUID } from 'node:crypto';
import { WalletUtils, DepositResult,
  MPESA_KEYS , AuthResponse,
  TRANSACTION_TYPE } from '../dtos/wallet.utils'
import { PrismaService } from '../../prisma/prisma.service'
import { ParticipantRole,
  Currency, TransactionType } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
import { withRetry } from '../libs/retry';

@Injectable()
export class DepositCommandHandler implements 
        CommandHandlerInterface<DepositCommand> {
      
  constructor(private readonly prisma: PrismaService,
             ) {
  }
    
  name = 'DepositCommand'

  async handle(command: DepositCommand) {

    const timestamp = WalletUtils.formatTz();
    const { amount, phoneNumber, userWalletId, settlementWalletId, 
    externalWalletId } = command;
    const result = await this.authenticate();

    if (result !== undefined) {

        const {access_token } = result;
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

        const url = process.env.MPESA_STK_URL as string;

        try {

          const response = await fetch(url, {
              method: 'POST',
              body: JSON.stringify(body),
              headers: mHeaders
          })

          if (!response.ok) {
              const errorBody = await response.text();

              throw new Error(`Mpesa payment request failed ${errorBody}`)
          }

          const data = await response.json();

          this.handlePaymentResponse(data, command);

        } catch(error) {
            let message;
            if (error instanceof Error) message = error.message;
            else message= String(error)
            console.log(`Payment Error: ${message}`)
        }
    }
    
  }

      // Process deposit response
  async handlePaymentResponse(payload: DepositResult, 
                              command: DepositCommand) {

    const { 
      CheckoutRequestID, 
      ResponseCode, 
      CustomerMessage } = payload;

    const { 
      amount, 
      phoneNumber, 
      userWalletId, 
      settlementWalletId, 
      externalWalletId } = command;

    if (ResponseCode !== "0") {
          throw new Error(`${CustomerMessage}`)
    } 
    
    // Create transaction 
    await this.prisma.transaction.create({
          data: {
            type: TransactionType.DEPOSIT,
            amount: BigInt(amount), 
            idempotencyKey: CheckoutRequestID,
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

            if (!response.ok) {
                  throw new Error('Failed to authenticate Mpesa')
            }

            const result: AuthResponse = await response.json();
            console.log(`Auth result ${JSON.stringify(result)}`)
            return result;
        }, {})


  }
}
