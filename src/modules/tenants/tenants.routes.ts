import { FastifyInstance } from "fastify";
import { createTenant, createTenantInterface } from "./tenants.service.js";

export async function tenantRoutes(app : FastifyInstance) {
    app.post<{Body : createTenantInterface}>("/", async (request, reply) => {
        try{
            const tenant = await createTenant(request.body);
            console.log("Tenant created: "+tenant.name);
            reply.code(201).send(tenant);
        }   catch (err) {
            console.error("There was an error in creating the tenant. Please try again.");
        }
    }) 
}