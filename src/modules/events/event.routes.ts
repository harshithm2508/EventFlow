import type { FastifyInstance } from "fastify";
import type { Prisma } from "../../generated/prisma/client.js";
import { createEvent } from "./event.service.js";

interface CreateEventBody {
    eventType: string;
    payload: Prisma.InputJsonObject;
}

const createEventSchema = {
    headers: {
        type: "object",
        required: ["authorization"],
        properties: {
            authorization: { type: "string", pattern: "^Bearer \\S+$" },
        },
    },
    body: {
        type: "object",
        required: ["eventType", "payload"],
        additionalProperties: false,
        properties: {
            eventType: {
                type: "string",
                minLength: 1,
                maxLength: 100,
                pattern: "\\S",
            },
            payload: { type: "object" },
        },
    },
    response: {
        201: {
            type: "object",
            properties: {
                id: { type: "string" },
                eventType: { type: "string" },
                createdAt: { type: "string", format: "date-time" },
                deliveries: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: {
                            id: { type: "string" },
                            endpointId: { type: "string" },
                            status: { type: "string" },
                        },
                    },
                },
            },
        },
    },
} as const;

export async function eventRoutes(app: FastifyInstance) {
    app.post<{ Body: CreateEventBody; Headers: { authorization: string } }>(
        "/",
        { schema: createEventSchema },
        async (request, reply) => {
            const apiKey = request.headers.authorization.slice("Bearer ".length);

            try {
                const event = await createEvent({
                    apiKey,
                    eventType: request.body.eventType,
                    payload: request.body.payload,
                });

                return reply.code(201).send(event);
            } catch (error) {
                if (error instanceof Error && error.message === "Invalid API key") {
                    return reply.code(401).send({ message: "Invalid API key" });
                }

                throw error;
            }
        },
    );
}
