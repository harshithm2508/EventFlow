# EventFlow

EventFlow is a multi-tenant webhook delivery service. A tenant (any application that produces events) registers the URLs that should be notified and the event types each one cares about. The tenant then sends its events to a single API, and EventFlow stores each event and forwards it to every subscribed URL.

> **Status:** early development. Events are delivered once, during the API request. Retries, background delivery and signed webhooks are not built yet; see [Current limitations](#current-limitations).

**Stack:** TypeScript, Node.js, Fastify 5, Prisma 7, PostgreSQL

## How it works

```mermaid
sequenceDiagram
    participant T as Tenant
    participant E as EventFlow
    participant DB as PostgreSQL
    participant W as Subscribed endpoints

    T->>E: POST /events (API key, eventType, payload)
    E->>DB: Look up tenant by API key hash
    E->>DB: Save event
    E->>DB: Find endpoints subscribed to eventType
    par For each endpoint
        E->>W: POST { eventType, payload }
        W-->>E: Response, or timeout after 5 s
    end
    E-->>T: 201 { event, deliveries }
```

1. **Create a tenant.** The response contains an API key. Only its SHA-256 hash is stored, so the key cannot be shown again.
2. **Register webhook endpoints** with that key, listing the event types each URL subscribes to.
3. **Send events** with the same key. EventFlow saves the event, delivers it to all matching endpoints in parallel, and reports the result for each one.

The tenant is always identified from the API key, never from the request body.

## Getting started

You need Docker and a Node.js version supported by Prisma 7 (20.19+, 22.12+ or 24+).

```bash
git clone https://github.com/harshithm2508/EventFlow.git
cd EventFlow
npm install
cp .env.example .env
```

Fill in `.env`. These values match the local databases in `docker-compose.yaml`:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://eventflow:eventflow_dev_password@localhost:5432/eventflow
REDIS_URL=redis://localhost:6379
```

`DATABASE_URL` and `REDIS_URL` are both required at startup, although Redis is not used yet. `PORT` defaults to 3000.

Start the databases, set up Prisma and run the server:

```bash
docker compose up -d
npm run prisma:migrate
npm run prisma:generate
npm run dev
```

Check that the server can reach the database:

```bash
curl http://localhost:3000/health/ready
```

## API

| Method and path | API key | Purpose |
|---|---|---|
| `GET /health/live` | No | Server is running |
| `GET /health/ready` | No | Database is reachable (`503` if not) |
| `POST /tenants` | No | Create a tenant and its API key |
| `POST /webhook-endpoints` | Yes | Register a URL for one or more event types |
| `POST /events` | Yes | Save an event and deliver it |

Send the API key as `Authorization: Bearer <apiKey>`. The examples below use Bash syntax.

### Create a tenant

```bash
curl -X POST http://localhost:3000/tenants \
  -H "Content-Type: application/json" \
  -d '{"name": "Acme"}'
```

```json
{ "id": "<tenant-id>", "name": "Acme", "apiKey": "ef_live_..." }
```

Save the `apiKey` now; it is only returned once.

### Register a webhook endpoint

```bash
curl -X POST http://localhost:3000/webhook-endpoints \
  -H "Authorization: Bearer <apiKey>" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/webhooks", "subscribedEvents": ["order.created"]}'
```

```json
{ "id": "<endpoint-id>", "url": "https://example.com/webhooks", "subscribedEvents": ["order.created"] }
```

The URL must use `http` or `https`, and `subscribedEvents` needs at least one entry. Event types are matched exactly; there are no wildcards.

### Send an event

```bash
curl -X POST http://localhost:3000/events \
  -H "Authorization: Bearer <apiKey>" \
  -H "Content-Type: application/json" \
  -d '{"eventType": "order.created", "payload": {"orderId": "123"}}'
```

```json
{
  "event": {
    "id": "<event-id>",
    "tenantId": "<tenant-id>",
    "payload": { "orderId": "123" },
    "eventType": "order.created"
  },
  "deliveries": [{ "endpointId": "<endpoint-id>", "success": true }]
}
```

`payload` can be any JSON value except `null`. Each subscribed endpoint receives a `POST` with this body:

```json
{ "eventType": "order.created", "payload": { "orderId": "123" } }
```

A delivery succeeds if the endpoint returns a 2xx status within 5 seconds. `POST /events` returns `201` even when deliveries fail, so check `deliveries`. The list is empty if no endpoint subscribes to the event type.

### Errors

| Status | Meaning |
|---|---|
| `400` | Request body failed validation |
| `401` | API key is missing or invalid |
| `409` | This tenant has already registered that URL |
| `500` | Unexpected server error |

## Project structure

```text
prisma/
  schema.prisma          Database models
  migrations/            Migration history
src/
  server.ts              Starts and gracefully stops the server
  app.ts                 Builds the Fastify app: health checks and routes
  config/env.ts          Loads and validates environment variables
  lib/
    apiKey.ts            Generates and hashes API keys
    authenticate.ts      Resolves the tenant from the API key
    prisma.ts            Prisma client
  modules/
    tenants/             Tenant creation
    webhook-endpoints/   Endpoint registration
    events/              Event storage and delivery
```

In each module, `*.routes.ts` handles HTTP and validation, and `*.service.ts` handles database access and business logic.

### Data model

- **Tenant** owns one API key and any number of endpoints and events.
- **ApiKey** stores the hash of a tenant's key.
- **WebhookEndpoint** stores a URL and its subscribed event types. A URL is unique per tenant.
- **Event** stores the event type and JSON payload.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Run with reload on file changes |
| `npm run typecheck` | Check types without emitting files |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled server |
| `npm run prisma:migrate` | Create and apply migrations in development |
| `npm run prisma:generate` | Regenerate the Prisma client after schema changes |

## Current limitations

- Delivery happens inside the `POST /events` request, so slow endpoints delay the response by up to 5 seconds.
- Failed deliveries are not retried, and delivery results are not stored.
- Webhooks are not signed, so receivers cannot verify that they came from EventFlow.
- `POST /tenants` is unauthenticated, and endpoint URLs may point to private network addresses. Do not expose the service publicly as it stands.
- API keys cannot be rotated or revoked through the API.
- There are no automated tests.

Redis runs in Docker Compose, and BullMQ is installed, but the code does not use either yet.
