import type { FastifyInstance } from "fastify";
import { createEvent, type CreateEventInput } from "./events.service.js";

export async function eventRoutes(app : FastifyInstance){
    app.post<{ Body : CreateEventInput }>("/", async (request, reply) => {
        try{
            const event = await createEvent(request.body);
            reply.code(201).send(event);
        }   catch(err) {
            console.error("Unable to save. Check it");
        }
    })
}