import { readFileSync } from "node:fs";
const url = process.env.DATABASE_URL;
if (!url) { console.log("DATABASE_URL not set - skipping migration (demo works without a database)."); process.exit(0); }
const { default: pg } = await import("pg");
const client = new pg.Client({ connectionString: url });
await client.connect();
try { await client.query(readFileSync(new URL("../database/schema.sql", import.meta.url), "utf8")); console.log("Database schema is up to date."); }
finally { await client.end(); }
