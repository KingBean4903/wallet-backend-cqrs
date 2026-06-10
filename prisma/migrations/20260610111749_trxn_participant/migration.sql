/*
  Warnings:

  - You are about to drop the column `destinationWalletId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `sourceWalletId` on the `Transaction` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "ParticipantRole" AS ENUM ('source', 'destination', 'settlement', 'external_provider', 'fee');

-- AlterTable
ALTER TABLE "Transaction" DROP COLUMN "destinationWalletId",
DROP COLUMN "sourceWalletId";

-- CreateTable
CREATE TABLE "TransactionParticipant" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "transactionId" UUID NOT NULL,
    "walletId" UUID NOT NULL,
    "role" "ParticipantRole" NOT NULL,

    CONSTRAINT "TransactionParticipant_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "TransactionParticipant" ADD CONSTRAINT "TransactionParticipant_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
