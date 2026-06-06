/*
  Warnings:

  - Made the column `idempotencyKey` on table `Transaction` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Transaction" ALTER COLUMN "idempotencyKey" SET NOT NULL;
