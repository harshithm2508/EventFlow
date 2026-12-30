import { FastifyInstance } from "fastify";
import { createTenant, type createTenantInterface } from "./tenants.service.js";

const createTenantSchema = {
    body: {
        type: "object",
        required: ["name"],
        properties: {
            // Must contain at least one non-whitespace character
            name: { type: "string", maxLength: 255, pattern: "\\S" },
        },
    },
};

export async function tenantRoutes(app : FastifyInstance) {
    app.post<{Body : createTenantInterface}>("/", { schema: createTenantSchema }, async (request, reply) => {
        try {
            const tenant = await createTenant(request.body);

            // Log only the id: the tenant object contains the raw API key
            request.log.info({ tenantId: tenant.id }, "Tenant created");

            return reply.code(201).send(tenant);
        }   catch (error) {
            request.log.error({ err: error }, "Failed to create tenant");

            return reply.code(500).send({ error: "Failed to create tenant" });
        }
    })
}
