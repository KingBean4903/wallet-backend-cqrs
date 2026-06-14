-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "last_recon_at" TIMESTAMP(3),
ADD COLUMN     "recon_attempts" BIGINT NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "Transaction_state_createdAt_idx" ON "Transaction"("state", "createdAt");
