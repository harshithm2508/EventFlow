import type { FastifyInstance } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { createWebhookEndpoint } from "./webhook-endpoint.service.js";

interface CreateWebhookEndpointBody {
    url: string;
    subscribedEvents: string[];
}

const createWebhookEndpointSchema = {
    headers: {
        type: "object",
        required: ["authorization"],
        properties: {
            authorization: { type: "string", pattern: "^Bearer \\S+$" },
        },
    },
    body: {
        type: "object",
        required: ["url", "subscribedEvents"],
        additionalProperties: false,
        properties: {
            url: {
                type: "string",
                format: "uri",
                pattern: "^https?://",
                maxLength: 2048,
            },
            subscribedEvents: {
                type: "array",
                minItems: 1,
                uniqueItems: true,
                items: {
                    type: "string",
                    minLength: 1,
                    maxLength: 100,
                    pattern: "\\S",
                },
            },
        },
    },
    response: {
        201: {
            type: "object",
            properties: {
                id: { type: "string" },
                url: { type: "string" },
                subscribedEvents: { type: "array", items: { type: "string" } },
                secret: { type: "string" },
            },
        },
    },
} as const;

export async function webhookRoutes(app: FastifyInstance) {
    app.post<{ Body: CreateWebhookEndpointBody; Headers: { authorization: string } }>(
        "/",
        { schema: createWebhookEndpointSchema },
        async (request, reply) => {
            const apiKey = request.headers.authorization.slice("Bearer ".length);

            try {
                const endpoint = await createWebhookEndpoint({
                    apiKey,
                    url: request.body.url,
                    subscribedEvents: request.body.subscribedEvents,
                });

                return reply.code(201).send(endpoint);
            } catch (error) {
                if (error instanceof Error && error.message === "Invalid API key") {
                    return reply.code(401).send({ message: "Invalid API key" });
                }

                // @@unique([tenantId, url]): this tenant already registered this URL
                if (
                    error instanceof Prisma.PrismaClientKnownRequestError &&
                    error.code === "P2002"
                ) {
                    return reply
                        .code(409)
                        .send({ message: "A webhook endpoint with this URL already exists" });
                }

                throw error;
            }
        },
    );
}
