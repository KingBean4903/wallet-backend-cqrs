import { TransactionRepository  } from '../../interfaces/repository.interface';
import { Injectable } from '@nestjs/common';
import { Prisma,
  PrismaClient, OutboxStatus, ParticipantRole,
  Transaction, TransactionType, TransactionParticipant,
  TransactionState } from '@prisma/client';
import { MCallbackMetadata }  from '../../dtos/wallet.utils'
import { PrismaService } from '../../../prisma/prisma.service'

export type TrxnWithParticipants = 
    Prisma.TransactionGetPayload<{
        include:{
          participants: true
        }
}>;

@Injectable()
export class DepositRepo implements TransactionRepository {

  constructor(
  private readonly prisma: PrismaService
  ){}

  async create(trxn: TrxnWithParticipants) {

    await this.prisma.$transaction(async (tx) => {

        const callback= await tx.callback.findUnique({
            where : { providerRef: trxn.idempotencyKey },
        });

        if (callback !== null) {
  
        const wallets = this.extractWallets(trxn)

        await tx.transaction.update({
            where: {  idempotencyKey: trxn.idempotencyKey},
            data: {
              state: TransactionState.PROCESSING,
              entries: {
                  create: [
                      { 
                        debit: BigInt(trxn.amount),
                        credit: BigInt(0),
                        walletId: wallets[ParticipantRole.settlement]
                      },
                      { 
                        debit: BigInt(0),
                        credit: BigInt(trxn.amount),
                        walletId: wallets[ParticipantRole.external_provider]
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
                status: OutboxStatus.pending,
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

  async findById(id: string) { return null}

  async findByIdempotency(id: string): Promise<TrxnWithParticipants | null> {
    const trxn = await this.prisma.transaction.findUnique({
                    where: { idempotencyKey: id},
                    include: { participants: true } 
            })
    return trxn;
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

    await this.prisma.$transaction(async (tx) => {

        // Create ledger entries SETTLEMENT -> WALLET
        // Update trxn to closed
        // Create Outbox
        
        const trxn = await this.findByIdempotency(idempotencyKey);

        if (trxn !== null) {
            
          const wallets = this.extractWallets(trxn)

          await tx.transaction.update({
              where: {  idempotencyKey: idempotencyKey},
              data: {
                state: TransactionState.COMPLETED,
                entries: {
                    create: [
                          { 
                            debit: BigInt(trxn.amount),
                            credit: BigInt(0),
                            walletId: wallets[ParticipantRole.settlement]
                          },
                          { 
                            debit: BigInt(0),
                            credit: BigInt(trxn.amount),
                            walletId: wallets[ParticipantRole.destination]                         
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
                    accountId    : wallets[ParticipantRole.destination]as string,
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



  private extractWallets(trxn: TrxnWithParticipants)  {
        
        
          let wallets: Record<string, string> = {};
      
          for (let x of trxn?.participants) {     
               wallets[x.role] = x.walletId;
          };

          console.log(`Wallets ${JSON.stringify(wallets)}`)

          return wallets;
  }
}
