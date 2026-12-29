import { url } from "node:inspector";
import { ApiKey, Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { getTenantFromApiKey } from "../../lib/api-key.js";
import crypto from "node:crypto";

export interface CreateWebhookEndpoint {
    apiKey : string,
    url: string,
    subscribedEvents: string[]
}

export interface CreateWebhookEndpointResponse {
    id: string,
    url: string,
    subscribedEvents : string[],
    secret : string
}

export async function createWebhookEndpoint (input : CreateWebhookEndpoint) : Promise<CreateWebhookEndpointResponse> {
    const secret = crypto.randomBytes(32).toString("hex");

    const tenantId = await getTenantFromApiKey(input.apiKey);

    const webhookEndpoint = await prisma.webhookEndpoint.create({
        data: {
            url: input.url,
            subscribedEvents: input.subscribedEvents,
            secret: secret,
            tenantId: tenantId
        }
    })

    return{
        id: webhookEndpoint.id,
        url: webhookEndpoint.url,
        subscribedEvents: webhookEndpoint.subscribedEvents,
        secret: secret
    }
}
