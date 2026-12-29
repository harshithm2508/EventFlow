import { prisma } from "../../lib/prisma.js";

export interface WebhookEndpointInputInterface {
    tenantId: string,
    url: string,
    subscribedEvents: string[]
}

export async function createWebhookEndpoint(input : WebhookEndpointInputInterface) {
    const webhookEndpoint = await prisma.webhookEndpoint.create({
        data: {
            tenantId: input.tenantId,
            url: input.url,
            subscribedEvents: input.subscribedEvents,
        },
        select: {
            id: true,
            url: true,
            subscribedEvents: true
        }
    })

    return webhookEndpoint;
}