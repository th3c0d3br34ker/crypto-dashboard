import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

// Validate that DATABASE_URL is set
if (!process.env.DATABASE_URL) {
	throw new Error("DATABASE_URL environment variable is not set");
}

// Create a connection pool for database connections
const pool = new Pool({
	connectionString: process.env.DATABASE_URL,
});

// Create and export the Drizzle database instance
export const db = drizzle(pool, { schema });
