import { FastifyInstance } from "fastify";
import { createEvent, EventInputInterface } from "./events.service.js";

export async function eventRoutes(app : FastifyInstance){
    app.post<{ Body : EventInputInterface }>("/", async (request, reply) => {
        try{
            const event = await createEvent(request.body);
            reply.code(201).send(event);
        }   catch(err) {
            console.error("Unable to save. Check it");
        }
    })
}