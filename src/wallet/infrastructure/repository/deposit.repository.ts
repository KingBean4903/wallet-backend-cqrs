import { TransactionRepository  } from '../../interfaces/repository.interface';
import { Injectable } from '@nestjs/common';
import { 
  PrismaClient, OutboxStatus,
  Transaction, TransactionType,
  TransactionState } from '@prisma/client';
import { MCallbackMetadata }  from '../../dtos/wallet.utils'

@Injectable()
export class DepositRepo implements TransactionRepository {

  private readonly prisma: PrismaClient
  
  constructor() {}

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
                          walletId: 'SETTLEMENT_ACCOUNT'
                        },
                        { 
                          debit: BigInt(0),
                          credit: BigInt(trxn.amount),
                          walletId: 'USER_WALLET'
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

}
