# EventFlow: code for review

EventFlow is a webhook delivery service. It sits between senders (tenants, such as Swiggy) and the webhook endpoints those tenants register.

**Stack:** TypeScript, Fastify 5, Prisma 7, PostgreSQL. Redis and BullMQ are installed but not used by the code yet.

## How an event flows

1. A sender calls `POST /events` with `tenantId`, `eventType` and `payload`.
2. EventFlow saves the event in the `Event` table.
3. It finds that tenant's endpoints whose `subscribedEvents` include the `eventType`.
4. It sends a `POST` with `{ eventType, payload }` to each of them, with a 5-second timeout.
5. It responds with `201` and `{ event, deliveries }`, where `deliveries` shows success or failure for each endpoint.

## Routes

| Route | Purpose |
|---|---|
| `GET /health/live` | Server is up |
| `GET /health/ready` | Database is reachable |
| `POST /tenants` | Create a tenant |
| `POST /webhook-endpoints` | Register an endpoint for a tenant |
| `POST /events` | Receive an event and deliver it |

`src/modules/events/events.routes.ts` is not registered in `app.ts`. `POST /events` is handled by `src/lib/eventAccepter.ts`.

## Code

Each block is an exact copy of the file named above it. Environment values and generated Prisma code are left out.

### `src/server.ts`

```ts
import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";

const app = buildApp();

async function start() {
    try {
        await app.listen({
            port: env.PORT,
            host: '0.0.0.0',
        });

        app.log.info(`EventFlow server running on port ${env.PORT}`);
    }   catch (error) {
        app.log.error(error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

async function shutdown() {
    app.log.info("Shutting down EventFlow...");

    try{
        await app.close();
        await prisma.$disconnect();

        process.exit(0);
    }   catch(error){
        app.log.error(error);
        process.exit(1);
    }
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

void start();
```

### `src/app.ts`

```ts
import Fastify from "fastify";

import { prisma } from "./lib/prisma.js";
import { tenantRoutes } from "./modules/tenants/tenants.routes.js";
import { webhookEndpointRoutes } from "./modules/webhook-endpoints/webhook-endpoints.routes.js";
import { eventAccepterRoute } from "./lib/eventAccepter.js";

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

    app.register(tenantRoutes, { prefix: "/tenants"});
    app.register(webhookEndpointRoutes, { prefix: "/webhook-endpoints"});
    app.register(eventAccepterRoute, { prefix: "/events"});

    return app;
}
```

### `src/lib/eventAccepter.ts`

```ts
import { FastifyInstance } from "fastify";
import { createEvent, EventInputInterface, sendEventToReceiver } from "../modules/events/events.service.js";

export async function eventAccepterRoute (app : FastifyInstance) {
    app.post<{ Body : EventInputInterface }>("/", async (request, reply) => {
        try{
            const event = await createEvent(request.body);
            const deliveries = await sendEventToReceiver(request.body);
            console.log("Event is saved in the table and sent to the receiver.");
            return reply.code(201).send({ event, deliveries});
        }   catch (err) {
            request.log.error({err}, "Unable to persist or send the event.");
            return reply.code(500).send({ error : "Unable to process event."});
        }
        
    });
}
```

### `src/modules/events/events.routes.ts`

```ts
import { FastifyInstance } from "fastify";
import { createEvent, EventInputInterface } from "./events.service.js";

export async function eventRoutes(app : FastifyInstance){
    app.post<{ Body : EventInputInterface }>("/", async (request, reply) => {
        try{
            const event = await createEvent(request.body);
            reply.code(201).send(event);
        }   catch(err) {
            console.error("Unable to save. Check it");
        }
    })
}
```

### `src/modules/events/events.service.ts`

```ts
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";

export interface EventInputInterface {
    tenantId: string,
    eventType: string,
    payload: Prisma.InputJsonValue,
}

export async function sendEventToReceiver(event : EventInputInterface){
    const endpoints = await prisma.webhookEndpoint.findMany({
        where: {
            tenantId: event.tenantId,
            subscribedEvents: { has: event.eventType },
        }, 
        select: {id : true, url: true}
    })

    return Promise.all(endpoints.map(async (endpoint) => {
        try {
            const response = await fetch(endpoint.url, {
                method: "POST",
                headers: { "content-type": "application/json"},
                body: JSON.stringify({
                    eventType: event.eventType,
                    payload: event.payload,
                }),
                signal: AbortSignal.timeout(5000),
            })

            return {
                endpointId: endpoint.id,
                success: response.ok
            }
        }   catch (err) {
            console.error(`Could not send event to ${endpoint.url}`, err);
            return { endpointId: endpoint.id,
                success: false
            };
        }
    }))
}

export async function createEvent (input : EventInputInterface) {
    const event = await prisma.event.create({
        data: {
            tenantId: input.tenantId,
            eventType: input.eventType,
            payload: input.payload
        }, 
        select: {
            id: true,
            tenantId: true,
            payload: true,
            eventType: true
        }
    })

    return event;
}
```

### `src/modules/tenants/tenants.routes.ts`

```ts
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
```

### `src/modules/tenants/tenants.service.ts`

```ts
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
```

### `src/modules/webhook-endpoints/webhook-endpoints.routes.ts`

```ts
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
```

### `src/modules/webhook-endpoints/webhook-endpoints.service.ts`

```ts
import { prisma } from "../../lib/prisma.js";

export interface WebhookEndpointInputInterface {
    tenantId: string,
    url: string,
    subscribedEvents: string[]
}

export async function createWebhookEndpoint(input : WebhookEndpointInputInterface) {
    const webhookEndpoint = await prisma.webhookEndpoint.create({
        data: {
            tenantId: input.tenantId,
            url: input.url,
            subscribedEvents: input.subscribedEvents,
        },
        select: {
            id: true,
            url: true,
            subscribedEvents: true
        }
    })

    return webhookEndpoint;
}
```

### `src/lib/prisma.ts`

```ts
import { PrismaPg  } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

import { env } from "../config/env.js";

const adapter = new PrismaPg({
    connectionString: env.DATABASE_URL,
});

export const prisma = new PrismaClient({adapter});
```

### `src/config/env.ts`

```ts
import "dotenv/config"

function required(name : string): string {
    const value = process.env[name];

    if(!value){
        throw new Error(`Missing environment variable: ${name}`);
    }

    return value;
}

const port = Number(process.env.PORT ?? 3000);

if(!Number.isInteger(port) || port < 1 || port > 65535){
    throw new Error("PORT must be valid TCP port.");
}

export const env = {
    NODE_ENV: process.env.NODE_ENV ?? "development",
    PORT: port,
    DATABASE_URL: required("DATABASE_URL"),
    REDIS_URL: required("REDIS_URL"),
}
```

### `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model Tenant {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())

  endpoints WebhookEndpoint[]
  events    Event[]
}

model WebhookEndpoint {
  id               String   @id @default(uuid())
  tenantId         String
  url              String
  subscribedEvents String[] @default([])
  createdAt        DateTime @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, url])
  @@index([tenantId])
}

model Event {
  id        String   @id @default(uuid())
  tenantId  String
  eventType String
  payload   Json
  createdAt DateTime @default(now())

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, createdAt])
}
```
