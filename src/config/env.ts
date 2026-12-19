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