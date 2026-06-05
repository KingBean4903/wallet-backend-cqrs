import { CommandHandlerInterface } from '../interfaces/wallet.command.handler.interface';
import { DepositCommand } from '../commands/deposit.command';
import {Injectable } from '@nestjs/common';
import { TransactionOrchestrator, repo } from '../wallet.state'
import { randomUUID } from 'node:crypto';
import { WalletUtils, DepositResult,
  MPESA_KEYS , AuthResponse,
  TRANSACTION_TYPE } from '../dtos/wallet.utils'

@Injectable()
export class DepositCommandHandler implements 
        CommandHandlerInterface<DepositCommand> {



  constructor(
      private readonly orchestrator: TransactionOrchestrator
  ) {}
    
  name = 'DepositCommand'

  async handle(command: DepositCommand) {

    const trxnId = randomUUID();
    const providerRef = `ws_CO_1007202409152617172396192`

    // REQUEST PROVIDER (MPESA)
    // TRANSACTION STATE = PENDING_PROVIDER
    repo.set(trxnId, {
        state: 'PENDING_PROVIDER',
        id: trxnId,
        amount: 5000
    });


    const timestamp = WalletUtils.formatTz();
    const { amount, phoneNumber } = command;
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

          this.handlePaymentResponse(data, amount);

        } catch(error) {
            console.log(`Payment Error: ${error.message}`)
        }
    }
    
  }

      // Process deposit response
  async handlePaymentResponse(payload: DepositResult, amount: string) {

    const { CheckoutRequestID, ResponseCode, CustomerMessage } = payload;

    if (ResponseCode !== "0") {
          throw new Error(`${CustomerMessage}`)
    } 

    // Create transaction 
    await this.prisma.transaction.create({
          data: {
            trxnType: TransactionType.deposit,
            amount: BigInt(amount), 
            idempotencyKey: CheckoutRequestID,
            fromAccountId: 'MPESA',
            state: 'PENDING_PROVIDER',
            toAccountId: 'SETTLEMENT',
            currency: Currency.KES,
          }
      })


  }


    async authenticate(): Promise<AuthResponse | undefined> {

    const encoded = WalletUtils.encodeCredentials();

    const params = new URLSearchParams();
    params.append("grant_type", "client_credentials");

    const url = `${process.env.MPESA_AUTH_URL}?${params}`;
    
    try {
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
    } catch(error) {
        console.error(`Auth Error: ${error.message}`);
    }

  }
}
