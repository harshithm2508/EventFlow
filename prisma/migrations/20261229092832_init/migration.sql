/*
  Warnings:

  - You are about to drop the column `enabled` on the `WebhookEndpoint` table. All the data in the column will be lost.
  - You are about to drop the column `secret` on the `WebhookEndpoint` table. All the data in the column will be lost.
  - You are about to drop the `ApiKey` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Delivery` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ApiKey" DROP CONSTRAINT "ApiKey_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "Delivery" DROP CONSTRAINT "Delivery_endpointId_fkey";

-- DropForeignKey
ALTER TABLE "Delivery" DROP CONSTRAINT "Delivery_eventId_fkey";

-- AlterTable
ALTER TABLE "WebhookEndpoint" DROP COLUMN "enabled",
DROP COLUMN "secret";

-- DropTable
DROP TABLE "ApiKey";

-- DropTable
DROP TABLE "Delivery";

-- DropEnum
DROP TYPE "DeliveryStatus";
