import { prisma } from "../../lib/prisma.js";

export interface CreateTenantInput {
    name: String;
}

export async function createTenant(input : CreateTenantInput) {
    const tenant = await prisma.tenant.create({
        data: {
            name: input.name.trim(),
        }, 
        select: {
            id: true,
            name: true,  
            createdAt: true
        }
    })

    return tenant;
}