import type { FastifyReply, FastifyRequest } from "fastify";
import { hashApiKey } from "./apiKey.js";
import { prisma } from "./prisma.js";

declare module "fastify" {
    interface FastifyRequest {
        // Set by authenticateTenant. Empty on routes that don't use it.
        tenantId: string;
    }
}

// Finds the tenant from the "Authorization: Bearer <apiKey>" header
export async function authenticateTenant(request : FastifyRequest, reply : FastifyReply) {
    const apiKey = request.headers.authorization?.match(/^Bearer +(\S+)$/i)?.[1];

    if (!apiKey) {
        return reply.code(401).send({ error: "Missing or invalid API key" });
    }

    try {
        const record = await prisma.apiKey.findUnique({
            where: { keyHash: hashApiKey(apiKey) },
            select: { tenantId: true },
        });

        if (!record) {
            return reply.code(401).send({ error: "Missing or invalid API key" });
        }

        request.tenantId = record.tenantId;
    }   catch (error) {
        request.log.error({ err: error }, "Failed to authenticate tenant");

        return reply.code(500).send({ error: "Unable to authenticate request" });
    }
}
