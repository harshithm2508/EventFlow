import { prisma } from "../../lib/prisma.js";

export interface CreateWebhookEndpointInput {
    url: string;
    subscribedEvents: string[];
}

export interface CreateWebhookEndpointResult {
    id: string;
    url: string;
    subscribedEvents: string[];
}

// tenantId must come from the authenticated API key, never from the request body
export async function createWebhookEndpoint(
    tenantId : string,
    input : CreateWebhookEndpointInput,
) : Promise<CreateWebhookEndpointResult> {
    return prisma.webhookEndpoint.create({
        data: {
            tenantId,
            url: input.url,
            subscribedEvents: input.subscribedEvents,
        },
        select: {
            id: true,
            url: true,
            subscribedEvents: true,
        },
    });
}
