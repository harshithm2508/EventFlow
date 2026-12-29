import type { FastifyInstance } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { createDelivery } from "./delivery.service.js";

interface CreateDeliveryBody {
    eventId: string;
    endpointId: string;
}

const createDeliverySchema = {
    headers: {
        type: "object",
        required: ["authorization"],
        properties: {
            authorization: { type: "string", pattern: "^Bearer \\S+$" },
        },
    },
    body: {
        type: "object",
        required: ["eventId", "endpointId"],
        additionalProperties: false,
        properties: {
            eventId: { type: "string", format: "uuid" },
            endpointId: { type: "string", format: "uuid" },
        },
    },
    response: {
        201: {
            type: "object",
            properties: {
                id: { type: "string" },
                eventId: { type: "string" },
                endpointId: { type: "string" },
                status: { type: "string" },
                attempts: { type: "integer" },
                createdAt: { type: "string", format: "date-time" },
            },
        },
    },
} as const;

const errorStatusCodes: Record<string, number> = {
    "Invalid API key": 401,
    "Event not found": 404,
    "Webhook endpoint not found": 404,
    "Webhook endpoint is disabled": 409,
};

export async function deliveryRoutes(app: FastifyInstance) {
    app.post<{ Body: CreateDeliveryBody; Headers: { authorization: string } }>(
        "/",
        { schema: createDeliverySchema },
        async (request, reply) => {
            const apiKey = request.headers.authorization.slice("Bearer ".length);

            try {
                const delivery = await createDelivery({
                    apiKey,
                    eventId: request.body.eventId,
                    endpointId: request.body.endpointId,
                });

                return reply.code(201).send(delivery);
            } catch (error) {
                // @@unique([eventId, endpointId]): this event already has a delivery for this endpoint
                if (
                    error instanceof Prisma.PrismaClientKnownRequestError &&
                    error.code === "P2002"
                ) {
                    return reply
                        .code(409)
                        .send({ message: "A delivery for this event and endpoint already exists" });
                }

                if (error instanceof Error) {
                    const statusCode = errorStatusCodes[error.message];

                    if (statusCode) {
                        return reply.code(statusCode).send({ message: error.message });
                    }
                }

                throw error;
            }
        },
    );
}
