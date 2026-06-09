import { TransactionRepository  } from '../../interfaces/repository.interface';
import { Injectable } from '@nestjs/common';
import { 
  PrismaClient, OutboxStatus,
  Transaction, TransactionType,
  TransactionState } from '@prisma/client';
import { MCallbackMetadata }  from '../../dtos/wallet.utils'
import { PrismaService } from '../../../prisma/prisma.service'

@Injectable()
export class DepositRepo implements TransactionRepository {

  
    private readonly SETTLEMENT_ACC = 'ecfe4c9a-b2eb-4773-9c84-263c044f2d9f';
    private readonly MPESA_EXTERNAL = '16e6eedb-2f49-47ee-9500-6224da2d1cb6';

  constructor(
  private readonly prisma: PrismaService
  ){}

  async create(trxn: Transaction) {

    await this.prisma.$transaction(async (tx) => {

        const callback= await tx.callback.findUnique({
            where : { providerRef: trxn.idempotencyKey }
        });

        if (callback !== null) {

        await tx.transaction.update({
            where: {  idempotencyKey: trxn.idempotencyKey},
            data: {
              state: TransactionState.PROCESSING,
              entries: {
                  create: [
                        { 
                          debit: BigInt(trxn.amount),
                          credit: BigInt(0),
                          walletId: this.SETTLEMENT_ACC
                        },
                        { 
                          debit: BigInt(0),
                          credit: BigInt(trxn.amount),
                          walletId: this.MPESA_EXTERNAL
                        }
                  ]
              }
            }
        });

       
        await tx.outboxEvents.create({
              data: {
                topic: process.env.MPESA_DEPOSIT_TOPIC as string,
                aggregateType: 'Transaction',
                aggregateId: `${callback.providerRef}`,
                payload: callback,
                eventType: 'deposit',
                status: OutboxStatus.processing,
              }
        });

        }

    })
    
  }

  async saveCallback(callback: MCallbackMetadata) {

     try {

       await this.prisma.callback.create({
            data: {
               providerRef: callback.checkoutRequestId,
               provider: 'MPESA',
               payload: {
               checkoutRequestId: callback.checkoutRequestId,
               merchantRequestId: callback.merchantRequestId,
               mpesaReceiptNumber: callback.MpesaReceiptNumber,
               phoneNumber: callback.PhoneNumber,
               amount: callback.Amount,
               processAt:  callback.processDate,
              }
            } 

       });
      } catch (error) {
            let message;
            if (error instanceof Error) message = error.message;
            else message = String(error);
            console.log(`${error.message}`)
      }
  }

  async update(trxn: Transaction) {

  }

  async findById(id: string) {
    return null;
  }
  
  async updateState(id: string, state: TransactionState) {
  }

  async findByProviderRef(ref: string) {

      return null;
  }

  async findByIdempotencyKey(key: string) {
      return null;
  }

  async completeMpesaDeposit(idempotencyKey: string) {

    console.log(`Process payment complete ,${idempotencyKey}`)

    const USER_WALLET = '8e5114ca-b05b-45dd-9187-01798132bc1f'

    const SETTLEMENT_ACC = 'ecfe4c9a-b2eb-4773-9c84-263c044f2d9f';
    await this.prisma.$transaction(async (tx) => {

        // Create ledger entries SETTLEMENT -> WALLET
        // Update trxn to closed
        // Create Outbox
        
     
          const trxn = await tx.transaction.findUnique({
                  where: { idempotencyKey: idempotencyKey } 
          })

          if (trxn !== null) {
            

          await tx.transaction.update({
              where: {  idempotencyKey: idempotencyKey},
              data: {
                state: TransactionState.COMPLETED,
                entries: {
                    create: [
                          { 
                            debit: BigInt(trxn.amount),
                            credit: BigInt(0),
                            walletId: SETTLEMENT_ACC
                          },
                          { 
                            debit: BigInt(0),
                            credit: BigInt(trxn.amount),
                            walletId: USER_WALLET
                          }
                    ]
                }
              }
          });


          await tx.outboxEvents.create({
                data: {
                  topic: process.env.MPESA_DEPOSIT_TOPIC as string,
                  aggregateType: 'Transaction',
                  aggregateId: `${idempotencyKey}`,
                  eventType: 'DepositCompleted',
                  status: OutboxStatus.completed,
                  publishedAt: new Date(),
                  payload: {
                    transactionId: idempotencyKey as string,
                    accountId    : USER_WALLET as string,
                    amount       : `${trxn.amount}`,
                    currency     : 'KES',
                    provider     : 'MPESA',
                    status       : 'COMPLETED'
                  }
                }
          });

          }

  
  })
  }
}
