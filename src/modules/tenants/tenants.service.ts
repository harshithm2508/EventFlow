import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../../lib/prisma.js";

export interface CreateTenantInput {
    name : string;
}

export interface CreateTenantResult {
    id : string;
    name : string;
    // Raw key, only available at creation
    apiKey : string;
}

export async function createTenant(input : CreateTenantInput) : Promise<CreateTenantResult> {
    const apiKey = generateApiKey();
    const keyHash = hashApiKey(apiKey);

    const tenant = await prisma.tenant.create({
        data: {
            name: input.name.trim(),
            apiKey: {
                create: {
                    keyHash
                }
            }, 
        }, 
        select : {
            id: true, 
            name: true
        }
    })

    return {...tenant, apiKey};
}

function generateApiKey() : string {
    return `ef_live_${randomBytes(32).toString("hex")}`;
}

function hashApiKey(apiKey : string) : string {
    return createHash("sha256").update(apiKey).digest("hex");
}