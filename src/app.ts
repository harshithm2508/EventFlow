import Fastify from "fastify";

import { prisma } from "./lib/prisma.js";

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

    return app;
}