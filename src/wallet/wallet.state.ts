import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProcessorFactory } from './dtos/wallet.processor.factory';
import { Transaction, TransactionType, TransactionState } from
'@prisma/client'
import { WalletUtils, ICallbackMetadata } from './dtos/wallet.utils'
import { PrismaClient } from '@prisma/client';

export enum ETransactionState {
  PENDING="PENDING",
  RESERVED="RESERVED",
  PENDING_PROVIDER="PENDING_PROVIDER",
  PROCESSING="PROCESSING",
  COMPLETED="COMPLETED",
  FAILED="FAILED"
}

export type TransactionEvent = 
  | { type: "TRANSFER_REQUESTED"; transactionId: string; }
  | { type: "FUNDS_RESERVED"; transactionId: string}
  | { type: "PROVIDER_REQUESTED"; providerRef: string; transactionId: string}
  | { 
    type: "PROVIDER_CONFIRMED"; 
    transactionId: string; 
  } |
  { 
    type: "LEDGER_POSTED"; 
    transactionId: string; 
  }
  | { type: "PROVIDER_FAILED"; transactionId: string }
  | { type: "COMPLETE"; transactionId: string}
  | { type: "FAIL"; transactionId: string }

export type SideEffect = 
  | { type: "RESERVE_FUNDS"; transactionId: string }
  | { type: "CALL_PROVIDER"; transactionId: string }
  | { type: "POST_LEDGER"; transactionId: string }
  | { type: "RELEASE_RESERVATION"; transactionId: string }
  | { type: "PUBLISH_EVENT"; transactionId: string }

type Transition = {
    nextState: TransactionState;
    effects: SideEffect[];
}

export const transitions: 
    Record<TransactionState, Partial<Record<string, Transition>>> = 
{
    [TransactionState.PENDING]: {
        TRANSFER_REQUESTED: {
            nextState: TransactionState.RESERVED,
            effects: [{type: "RESERVE_FUNDS", transactionId: ""}]
        }
    },

    [TransactionState.RESERVED]: {
        FUNDS_RESERVED: {
            nextState: TransactionState.PENDING_PROVIDER,
            effects: [{ type: "CALL_PROVIDER", transactionId: ""}]
        }
    },

    [TransactionState.PENDING_PROVIDER]: {
        PROVIDER_CONFIRMED: {
          nextState: TransactionState.PROCESSING,
          effects: [{type: "POST_LEDGER", transactionId: ""}]
        },
        PROVIDER_FAILED: {
          nextState: TransactionState.FAILED,
          effects: [{ type: "RELEASE_RESERVATION" , transactionId: "" }]
        }
    },

    [TransactionState.PROCESSING]: {
        LEDGER_POSTED: {
            nextState: TransactionState.COMPLETED,
            effects: []
        }
    },
    [TransactionState.CANCELLED]: {},
    [TransactionState.COMPLETED]: {},
    [TransactionState.FAILED]: {}
}
@Injectable()
export class StateMachineEngine {
    async handle(
        state: TransactionState,
        event: TransactionEvent
    ): Promise<Transition| null> {

        const eventType = event.type;

        const stateTransitions = transitions[state];

        if (!stateTransitions) return null;
        const transition = stateTransitions[eventType];

        if (!transition) return null;
        return transition;
    }
}

// Orchestrator
@Injectable()
export class TransactionOrchestrator {

    @Inject()
    private engine: StateMachineEngine;

    @Inject()
    private readonly factory: ProcessorFactory;

    @Inject()
    private readonly prisma: PrismaService


  constructor(
  ) {
    this.engine = new StateMachineEngine();
    this.factory = new ProcessorFactory();
    this.prisma = new PrismaService();
  }

  async handleEvent(event: TransactionEvent, tx: any) {

      const transaction = 
        await this.prisma.transaction.findFirst({
            where: { providerRef: event.transactionId },
             include: { 
              participants: true
            }
        });

      if (transaction) {

        const result = await this.engine.handle(
                          transaction.state,
                          event);

        if (!result) return;

        await this.prisma.transaction.update({
            where: { id : transaction .id},
            data: {
                  state: result.nextState
            }
        });


        console.log('Effect', result.effects)
        console.log(`Effect Transaction ${transaction}`)

        
        for (const effect of result.effects) {
            await this.executeEffect(effect, transaction);
        }
      }
    
  }

  private async executeEffect(effect: SideEffect,
                              transaction: Transaction) {

      const processor = 
        this.factory.get(transaction.type)

      console.log(`Processor ${processor}`)

      switch(effect.type) {
          case "RESERVE_FUNDS":
            // DB lock + reserve logic
            break;
          case "CALL_PROVIDER":
            // Mpesa / Card API call
            break;
          case "POST_LEDGER":
            processor?.postLedger(transaction)
            break;
          case "RELEASE_RESERVATION":
            // rollback reserved funds
            //
            break;
          case "PUBLISH_EVENT":
             // await this.kafka.publish("wallet.events", effect.event);
            break;
      }
  }
}
