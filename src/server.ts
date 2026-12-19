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