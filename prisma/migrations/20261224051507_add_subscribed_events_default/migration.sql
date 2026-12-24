-- Make WebhookEndpoint.subscribedEvents default to an empty array and never NULL.
-- Prisma emits only the DEFAULT; NOT NULL on list columns is added manually.

-- AlterTable
ALTER TABLE "WebhookEndpoint" ALTER COLUMN "subscribedEvents" SET DEFAULT ARRAY[]::TEXT[];

-- Backfill (no-op on an empty table, required before SET NOT NULL otherwise)
UPDATE "WebhookEndpoint" SET "subscribedEvents" = ARRAY[]::TEXT[] WHERE "subscribedEvents" IS NULL;

-- AlterTable
ALTER TABLE "WebhookEndpoint" ALTER COLUMN "subscribedEvents" SET NOT NULL;
