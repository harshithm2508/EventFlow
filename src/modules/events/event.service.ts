import { Prisma } from "../../generated/prisma/client.js";
import { getTenantFromApiKey } from "../../lib/api-key.js";
import { prisma } from "../../lib/prisma.js";

export interface CreateEventInput {
    apiKey: string;
    eventType: string;
    payload: Prisma.InputJsonObject;
}

export async function createEvent(input: CreateEventInput) {
    const tenantId = await getTenantFromApiKey(input.apiKey);

    const endpoints = await prisma.webhookEndpoint.findMany({
        where: {
            tenantId,
            enabled: true,
            subscribedEvents: { has: input.eventType },
        },
        select: { id: true },
    });

    // Nested create: the event and its deliveries are saved in one transaction
    return prisma.event.create({
        data: {
            tenantId,
            eventType: input.eventType,
            payload: input.payload,
            deliveries: {
                create: endpoints.map((endpoint) => ({ endpointId: endpoint.id })),
            },
        },
        select: {
            id: true,
            eventType: true,
            createdAt: true,
            deliveries: {
                select: { id: true, endpointId: true, status: true },
            },
        },
    });
}
