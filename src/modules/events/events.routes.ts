import type { FastifyInstance } from "fastify";
import { createEvent, type CreateEventInput, sendEventToReceiver } from "./events.service.js";
import { authenticateTenant } from "../../lib/authenticate.js";

const createEventSchema = {
    body: {
        type: "object",
        required: ["eventType", "payload"],
        properties: {
            // Must contain at least one non-whitespace character
            eventType: { type: "string", maxLength: 255, pattern: "\\S" },
            // Any JSON value except null
            payload: { not: { const: null } },
        },
    },
};

export async function eventRoutes (app : FastifyInstance) {
    // Finds the tenant from the API key and sets request.tenantId
    app.addHook("onRequest", authenticateTenant);

    app.post<{ Body : Omit<CreateEventInput, "tenantId"> }>("/", { schema: createEventSchema }, async (request, reply) => {
        try{
            // tenantId comes from the API key, never from the request body
            const input : CreateEventInput = {
                tenantId: request.tenantId,
                eventType: request.body.eventType,
                payload: request.body.payload,
            };

            const event = await createEvent(input);
            const deliveries = await sendEventToReceiver(input);
            console.log("Event is saved in the table and sent to the receiver.");
            return reply.code(201).send({ event, deliveries});
        }   catch (err) {
            request.log.error({err}, "Unable to persist or send the event.");
            return reply.code(500).send({ error : "Unable to process event."});
        }
        
    });
}