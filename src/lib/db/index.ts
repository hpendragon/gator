import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { readConfig } from "../../config.js";
import * as schema from "./schema.js";

const config = readConfig();
const pool = new pg.Pool({
  connectionString: config.db_url,
});

export const db = drizzle(pool, { schema });
