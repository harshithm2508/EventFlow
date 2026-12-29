import { createHash } from "node:crypto";
import { prisma } from "./prisma.js";

export async function getTenantFromApiKey(apiKey: string): Promise<string> {
    const keyHash = createHash("sha256").update(apiKey).digest("hex");

    const apiKeyRecord = await prisma.apiKey.findUnique({
        where: { keyHash },
    });

    if (!apiKeyRecord) {
        throw new Error("Invalid API key");
    }

    return apiKeyRecord.tenantId;
}
