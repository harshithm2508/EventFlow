import Fastify from "fastify";

import { prisma } from "./lib/prisma.js";
import { tenantRoutes } from "./modules/tenants/tenants.routes.js";
import { webhookEndpointRoutes } from "./modules/webhook-endpoints/webhook-endpoints.routes.js";
import { eventAccepterRoute } from "./lib/eventAccepter.js";

export function buildApp() {
    const app = Fastify({
        logger: true,
    });

    // Filled in by authenticateTenant on routes that need an API key
    app.decorateRequest("tenantId", "");

    app.get("/health/live", async () => {
        return {
            status: "ok",
        }
    })

    app.get("/health/ready", async (_request, reply) => {
        try{
            await prisma.$queryRaw`SELECT 1`;

            return {
                status: 'ready',
                dependencies: {
                    database: "connected",
                },
            };
        }   catch (error) {
            app.log.error(
                {err: error},
                "Database readiness check failed",
            );

            return reply.code(503).send({
                status: "not_ready",
                dependencies: {
                    database: "disconnected",
                }
            })
        }
    });

    app.register(tenantRoutes, { prefix: "/tenants"});
    app.register(webhookEndpointRoutes, { prefix: "/webhook-endpoints"});
    app.register(eventAccepterRoute, { prefix: "/events"});

    return app;
}