import Fastify from "fastify";

import { prisma } from "./lib/prisma.js";
import { tenantRoutes } from "./modules/tenants/tenant.routes.js";
import { webhookRoutes } from "./modules/webhook-endpoints/webhook-endpoint.routes.js";
import { eventRoutes } from "./modules/events/event.routes.js";
import { deliveryRoutes } from "./modules/deliveries/delivery.routes.js";

export function buildApp() {
    const app = Fastify({
        logger: true,
    });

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

    app.register(tenantRoutes, { prefix: "/tenants" });
    app.register(webhookRoutes, { prefix: "/webhook-endpoints"})
    app.register(eventRoutes, { prefix: "/events" });
    app.register(deliveryRoutes, { prefix: "/deliveries" });

    return app;
}