import { prisma } from "../../lib/prisma.js";

export interface createTenantInterface {
    name : string
}

export async function createTenant(input : createTenantInterface) {
    const tenant = await prisma.tenant.create({
        data: {
            name : input.name.trim(),
        }, 
        select: {
            id: true,
            name: true
        }
    })

    return tenant;
}