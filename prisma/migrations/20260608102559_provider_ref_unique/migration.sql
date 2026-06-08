/*
  Warnings:

  - A unique constraint covering the columns `[providerRef]` on the table `Callback` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Callback_providerRef_key" ON "Callback"("providerRef");
