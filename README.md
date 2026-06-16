# Event-Driven Wallet Backend

A production-inspired wallet backend demonstrating distributed systems patterns commonly used in payment platforms.

The project focuses on a single transaction type: **Deposits**.

While wallet systems typically support payments, withdrawals, refunds, transfers, merchant settlements, and bill payments, these operations generally reuse the same underlying architecture:

* Event-Driven Architecture
* State Machines
* Kafka Messaging
* Outbox Pattern
* Double-Entry Ledgering
* Idempotency
* Reconciliation
* Eventual Consistency

By narrowing the scope to deposits, the project emphasizes correctness, reliability, recoverability, and financial consistency rather than feature breadth.

---

# Goals

This project demonstrates:

* Distributed systems design
* Event-driven workflows
* Financial transaction processing
* Double-entry accounting
* Failure recovery strategies
* Reconciliation processes
* Idempotent event handling
* Reliable message delivery
* Kafka consumer design
* Production-grade observability

---

# Architecture

```text
┌──────────────┐
│    Client    │
└──────┬───────┘
       │
       ▼
┌──────────────┐
│ Wallet API   │
└──────┬───────┘
       │
       ▼
┌─────────────────────┐
│ Transaction Service │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ External Provider   │
│ (e.g. M-PESA)       │
└──────┬──────────────┘
       │ Callback
       ▼
┌─────────────────────┐
│ Callback Handler    │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ Outbox Table        │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ Kafka               │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ Ledger Processor    │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ Transaction Update  │
└─────────────────────┘
```

---

# Deposit Lifecycle

```text
Deposit Request
       │
       ▼
Create Transaction
(PENDING_PROVIDER)
       │
       ▼
Initiate Provider Payment
       │
       ▼
Provider Callback
       │
       ▼
ProviderConfirmed Event
       │
       ▼
Kafka
       │
       ▼
Ledger Posting
       │
       ▼
LedgerPosted Event
       │
       ▼
Transaction Completed
```

---

# Transaction State Machine

```text
PENDING_PROVIDER
        │
        ├────────────► FAILED
        │
        ├────────────► CANCELLED
        │
        ▼
PROCESSING
        │
        ▼
COMPLETED
```

## PENDING_PROVIDER

Transaction created and payment request submitted to the provider.

Waiting for provider confirmation.

---

## PROCESSING

Provider has confirmed payment.

Ledger posting and transaction finalization are in progress.

---

## COMPLETED

Funds successfully posted to the ledger.

---

## FAILED

Provider rejected the transaction or reconciliation determined failure.

---

## CANCELLED

Customer cancelled the transaction before completion.

---

# Deposit Accounting

The system uses double-entry accounting.

## Accounts

| Account           | Type      |
| ----------------- | --------- |
| Settlement Wallet | Asset     |
| User Wallet       | Liability |

## Deposit Example

Customer deposits KES 1,000.

| Account           | Debit | Credit |
| ----------------- | ----- | ------ |
| Settlement Wallet | 1,000 |        |
| User Wallet       |       | 1,000  |

Result:

```text
Assets      +1000
Liabilities +1000
```

Accounting invariant:

```text
Total Debits = Total Credits
```

---

# Event-Driven Design

The system communicates through domain events.

## ProviderConfirmed

Generated when:

* Provider callback arrives
* Reconciliation confirms success

```json
{
  "eventType": "ProviderConfirmed",
  "transactionId": "txn_123"
}
```

---

## LedgerPosted

Generated after successful ledger posting.

```json
{
  "eventType": "LedgerPosted",
  "transactionId": "txn_123"
}
```

---

## TransactionCompleted

Generated after final state transition.

```json
{
  "eventType": "TransactionCompleted",
  "transactionId": "txn_123"
}
```

---

# Outbox Pattern

Publishing directly to Kafka after a database transaction can result in lost events.

Instead:

```text
BEGIN

Update Transaction

Insert Outbox Event

COMMIT
```

A dedicated publisher polls the Outbox table and publishes events to Kafka.

Benefits:

* Reliable event delivery
* Atomic state changes
* Recovery after crashes
* No lost events

---

# Callback Security

Provider callbacks are authenticated using HMAC signatures.

Headers:

```text
X-Signature
X-Timestamp
```

Verification:

```text
signature =
HMAC_SHA256(
  secret,
  timestamp + request_body
)
```

Additional protections:

* Idempotency enforcement

---

# Idempotency

Payment providers may retry callbacks.

The system guarantees that a deposit is processed exactly once.

Protection layers:

## Callback Layer

```text
provider_reference UNIQUE
```

Duplicate callbacks are ignored.

---

## Event Layer

```text
event_id UNIQUE
```

Prevents duplicate event processing.

---

## Consumer Layer

```text
transaction_id + event_type
```

Prevents duplicate ledger posting.

---

# Reconciliation

Callbacks are not guaranteed.

A reconciliation worker periodically scans transactions in:

```text
PENDING_PROVIDER
```

and queries the provider.

## Outcomes

| Provider Status | Action                 |
| --------------- | ---------------------- |
| Success         | Emit ProviderConfirmed |
| Failed          | Mark FAILED            |
| Cancelled       | Mark CANCELLED         |
| Pending         | Retry Later            |

This ensures transactions eventually converge to a final state.

---

# Failure Recovery

## Lost Callback

```text
PENDING_PROVIDER
      │
      ▼
Reconciliation
      │
      ▼
ProviderConfirmed
```

---

## Duplicate Callback

```text
Callback
      │
      ▼
Idempotency Check
      │
      ▼
Ignored
```

---

## Kafka Consumer Failure

```text
Event
  │
  ▼
Retry
  │
  ▼
Retry
  │
  ▼
DLQ
```

---

## Database Failure

```text
Retry
  │
  ▼
Retry
  │
  ▼
Kafka Replay
```

---

## Provider Cancellation

```text
PENDING_PROVIDER
      │
      ▼
CANCELLED
```

No ledger entries are created.

---

# Dead Letter Queues

The system uses domain-specific DLQs.

```text
wallet.transaction.dlq
```

DLQs are used only for unrecoverable processing failures.

Provider uncertainty is handled through reconciliation, not DLQs.

---

# Consistency Model

## Strong Consistency

Maintained within a database transaction.

Examples:

* Ledger Entries
* Transaction State
* Outbox Records

These are committed atomically.

---

## Eventual Consistency

Used between services.

Examples:

* Notifications
* Reporting
* Analytics
* Audit Pipelines

These converge asynchronously.

---

# Scalability

## API Layer

Stateless and horizontally scalable.

---

## Kafka

Consumer groups allow parallel processing.

---

## PostgreSQL

Future enhancements:

* Read replicas
* Table partitioning
* Archival strategy

---

## Redis

Used for:

* Callback idempotency
* Distributed locking
* Rate limiting

---

# Running the Project

## Prerequisites

* Docker
* Docker Compose
* Node.js 24
* PostgreSQL
* Kafka
* Redis

---

## Start Infrastructure

```bash
docker compose -f docker-compose.dev.yaml up --build

This will seed data and add table constraints

```

---

## Run Migrations

```bash
pnpm prisma migrate deploy
```

---


## Start Application

```bash
pnpm run start:dev
```

---

# API Endpoints

## Initiate Deposit

```http
POST /wallet/deposit
```

Example:

```json
{
    "phoneNumber": "254758917703",
    "userWalletId": "faad7555-5a4d-4370-af74-9ef355405ec7",
    "settlementWalletId": "a287337e-2df8-4e7d-8013-8fc4e6274df9",
    "externalWalletId": "63d2397c-b5ce-45a0-9c87-b47d589e33f7",
    "amount": "1"
}
```

---

## Provider Callback

```http
POST /wallet/v1/mpesa/callback
```

Protected by signature verification and domain whitelisting.

---

# Architectural Tradeoffs

## Why Kafka?

Pros:

* Decoupled services
* Event replay
* Reliable delivery
* Scalable consumers

Cons:

* Operational complexity
* Eventual consistency
* Additional infrastructure

---

## Why Outbox Pattern?

Pros:

* Prevents lost events
* Reliable publication

Cons:

* Additional polling worker
* Increased system complexity

---

## Why Reconciliation?

Pros:

* Handles lost callbacks
* Recovers from provider failures
* Ensures eventual correctness

Cons:

* Operational overhead
* Additional provider API calls

---

# Future Work

* Withdrawals
* Merchant Payments
* Internal Transfers
* Refunds
* Multi-Currency Support
* CQRS Read Models
* Event Sourcing
* Multi-Region Deployment
* Real-Time Fraud Detection

---

# Key Concepts Demonstrated

* Event-Driven Architecture
* Distributed Systems Design
* Double-Entry Accounting
* Kafka Messaging
* Outbox Pattern
* Idempotency
* State Machines
* Reconciliation
* Dead Letter Queues
* Eventual Consistency
* Failure Recovery
* Financial Auditability

This project demonstrates how financial systems remain correct and recoverable despite unreliable networks, duplicate callbacks, service failures, and asynchronous provider interactions.

