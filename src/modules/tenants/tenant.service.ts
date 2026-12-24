import { prisma } from "../../lib/prisma.js";
import { randomBytes, createHash } from "node:crypto";

export interface CreateTenantInput {
    name: String;
}

export async function createTenant(input : CreateTenantInput) {
    return await prisma.$transaction(async (tx) => {

        const tenant = await tx.tenant.create({
            data: {
                name: input.name.trim(),
            },
            select:{
                id: true,
                name: true,
                createdAt: true
            }
        })

        const apiKey = generateApiKey();
        const keyHash = hashApiKey(apiKey);

        await tx.apiKey.create({
            data: {
                tenantId: tenant.id,
                keyHash: keyHash
            }
        });

        return { ...tenant, apiKey }
    })
}

function generateApiKey() : string {
    return `ef_live_${randomBytes(32).toString("hex")}`;
}

function hashApiKey(apiKey: string) : string {
    return createHash("sha256").update(apiKey).digest("hex");
}