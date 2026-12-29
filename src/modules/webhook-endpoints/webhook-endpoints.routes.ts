import { FastifyInstance } from "fastify";
import { createWebhookEndpoint, type WebhookEndpointInputInterface } from "./webhook-endpoints.service.js";

export async function webhookEndpointRoutes (app: FastifyInstance) {
    app.post<{Body : WebhookEndpointInputInterface}>("/", async (request, reply) => {
        try{
            const webhookEndpoint = await createWebhookEndpoint(request.body);
            console.log("Created webhook endpoint: ", webhookEndpoint.url)
            reply.code(201).send(webhookEndpoint);
        }   catch (err) {
            console.error("There is an error in creating webhook endpoint. Please try again.");
        }
    })
}