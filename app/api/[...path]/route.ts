import { Pool } from "pg";
import { handle, type Db } from "../../../lib/server/api";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
let pool: Pool | undefined;
async function route(req: Request) {
  const url = process.env.DATABASE_URL;
  if (!url) return Response.json({ error: "NOT_CONFIGURED" }, { status: 503 });
  pool ??= new Pool({ connectionString: url, max: 3 });
  const db: Db = { query: async <T,>(sql: string, params?: unknown[]) => (await pool!.query(sql, params)).rows as T[] };
  return handle(db, req);
}
export { route as GET, route as POST };
