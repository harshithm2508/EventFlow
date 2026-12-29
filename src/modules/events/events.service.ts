import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";

export interface EventInputInterface {
    tenantId: string,
    eventType: string,
    payload: Prisma.InputJsonValue,
}

export async function sendEventToReceiver(event : EventInputInterface){
    const endpoints = await prisma.webhookEndpoint.findMany({
        where: {
            tenantId: event.tenantId,
            subscribedEvents: { has: event.eventType },
        }, 
        select: {id : true, url: true}
    })

    return Promise.all(endpoints.map(async (endpoint) => {
        try {
            const response = await fetch(endpoint.url, {
                method: "POST",
                headers: { "content-type": "application/json"},
                body: JSON.stringify({
                    eventType: event.eventType,
                    payload: event.payload,
                }),
                signal: AbortSignal.timeout(5000),
            })

            return {
                endpointId: endpoint.id,
                success: response.ok
            }
        }   catch (err) {
            console.error(`Could not send event to ${endpoint.url}`, err);
            return { endpointId: endpoint.id,
                success: false
            };
        }
    }))
}

export async function createEvent (input : EventInputInterface) {
    const event = await prisma.event.create({
        data: {
            tenantId: input.tenantId,
            eventType: input.eventType,
            payload: input.payload
        }, 
        select: {
            id: true,
            tenantId: true,
            payload: true,
            eventType: true
        }
    })

    return event;
}