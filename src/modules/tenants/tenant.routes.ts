import type { FastifyInstance } from "fastify";
import { createTenant, type CreateTenantInput } from "./tenant.service.js";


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
            }
        }
    }
} as const;

export async function tenantRoutes(app: FastifyInstance) {
    app.post<{ Body: CreateTenantInput }>("/", {schema: createTenantSchema}, async (request, reply) => {
        const tenant = await createTenant(request.body);

        return reply.code(201).send(tenant);
    })
}