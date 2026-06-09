-- CreateIndex
CREATE INDEX "OutboxEvents_status_createdAt_idx" ON "OutboxEvents"("status", "createdAt");
