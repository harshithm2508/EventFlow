import type { FastifyInstance } from "fastify";
import { Prisma } from "../../generated/prisma/client.js";
import { createTenant } from "./tenant.service.js";

interface CreateTenantBody {
    name: string;
}

const createTenantSchema = {
    body: {
        type: "object",
        required: ["name"],
        additionalProperties: false,
        properties: {
            name: {
                type: "string",
                minLength: 1,
                maxLength: 100,
                pattern: "\\S",
            }
        }
    }, 
    response: {
        201: {
            type: "object",
            properties: {
                id: { type: "string" },
                name: { type: "string" },
                createdAt: { type: "string", format: "date-time" },
                apiKey: { type: "string" },
            }
        }
    }
} as const;

export async function tenantRoutes(app: FastifyInstance) {
    app.post<{ Body: CreateTenantBody }>(
        "/",
        { schema: createTenantSchema },
        async (request, reply) => {
            try {
                const tenant = await createTenant({ name: request.body.name });

                return reply.code(201).send(tenant);
            } catch (error) {
                // Tenant names aren't unique, so this can only be an API key collision
                if (
                    error instanceof Prisma.PrismaClientKnownRequestError &&
                    error.code === "P2002"
                ) {
                    return reply
                        .code(409)
                        .send({ message: "Could not create tenant, please try again" });
                }

                throw error;
            }
        },
    );
}
