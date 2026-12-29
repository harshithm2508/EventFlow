import { getTenantFromApiKey } from "../../lib/api-key.js";
import { prisma } from "../../lib/prisma.js";

export interface CreateDeliveryInput {
    apiKey: string;
    eventId: string;
    endpointId: string;
}

export async function createDelivery(input: CreateDeliveryInput) {
    const tenantId = await getTenantFromApiKey(input.apiKey);

    // Scope both lookups to the tenant so one tenant can't use another's records
    const [event, endpoint] = await Promise.all([
        prisma.event.findFirst({
            where: { id: input.eventId, tenantId },
            select: { id: true },
        }),
        prisma.webhookEndpoint.findFirst({
            where: { id: input.endpointId, tenantId },
            select: { id: true, enabled: true },
        }),
    ]);

    if (!event) {
        throw new Error("Event not found");
    }

    if (!endpoint) {
        throw new Error("Webhook endpoint not found");
    }

    if (!endpoint.enabled) {
        throw new Error("Webhook endpoint is disabled");
    }

    return prisma.delivery.create({
        data: { eventId: event.id, endpointId: endpoint.id },
        select: {
            id: true,
            eventId: true,
            endpointId: true,
            status: true,
            attempts: true,
            createdAt: true,
        },
    });
}
