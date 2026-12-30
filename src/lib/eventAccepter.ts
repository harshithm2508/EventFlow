import type { FastifyInstance } from "fastify";
import { createEvent, type CreateEventInput, sendEventToReceiver } from "../modules/events/events.service.js";

export async function eventAccepterRoute (app : FastifyInstance) {
    app.post<{ Body : CreateEventInput }>("/", async (request, reply) => {
        try{
            const event = await createEvent(request.body);
            const deliveries = await sendEventToReceiver(request.body);
            console.log("Event is saved in the table and sent to the receiver.");
            return reply.code(201).send({ event, deliveries});
        }   catch (err) {
            request.log.error({err}, "Unable to persist or send the event.");
            return reply.code(500).send({ error : "Unable to process event."});
        }
        
    });
}