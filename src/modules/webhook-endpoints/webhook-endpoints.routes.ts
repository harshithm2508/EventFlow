import type { FastifyInstance } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { authenticateTenant } from "../../lib/authenticate.js";
import { createWebhookEndpoint, type CreateWebhookEndpointInput } from "./webhook-endpoints.service.js";

const createWebhookEndpointSchema = {
    body: {
        type: "object",
        required: ["url", "subscribedEvents"],
        properties: {
            url: { type: "string", format: "uri", pattern: "^https?://", maxLength: 2048 },
            subscribedEvents: {
                type: "array",
                minItems: 1,
                uniqueItems: true,
                // Must contain at least one non-whitespace character
                items: { type: "string", maxLength: 255, pattern: "\\S" },
            },
        },
    },
};

export async function webhookEndpointRoutes (app : FastifyInstance) {
    // Runs before the body is parsed, for every route in this file
    app.addHook("onRequest", authenticateTenant);

    app.post<{Body : CreateWebhookEndpointInput}>("/", { schema: createWebhookEndpointSchema }, async (request, reply) => {
        try {
            const webhookEndpoint = await createWebhookEndpoint(request.tenantId, request.body);

            request.log.info(
                { tenantId: request.tenantId, webhookEndpointId: webhookEndpoint.id },
                "Webhook endpoint created",
            );

            return reply.code(201).send(webhookEndpoint);
        }   catch (error) {
            // P2002: this tenant already registered this url
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
                return reply.code(409).send({ error: "This url is already registered" });
            }

            request.log.error({ err: error }, "Failed to create webhook endpoint");

            return reply.code(500).send({ error: "Failed to create webhook endpoint" });
        }
    })
}
