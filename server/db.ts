import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.warn("DATABASE_URL not set. Running in memory mode.");
}

export const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : new Pool({ connectionString: "postgres://mock:mock@localhost:5432/mock" }); // Mock connection string to satisfy Pool ctor or avoid it

// Actually, we should probably just export null/any if we know we won't use it.
// But some other imports might reference it.
export const db = process.env.DATABASE_URL ? drizzle(pool, { schema }) : null as any;
