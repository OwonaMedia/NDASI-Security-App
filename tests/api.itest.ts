// Integration test against a real PostgreSQL. Uses psql as a TEST-ONLY driver.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { handle, type Db } from "../lib/server/api";

const lit = (v: unknown): string => v === null || v === undefined ? "NULL" : typeof v === "boolean" ? String(v) : Array.isArray(v) ? `ARRAY[${v.map(lit).join(",")}]` : `'${String(v).replace(/'/g, "''")}'`;
function csv(s: string) { const rows: string[][] = [[""]]; let q = false; for (let i = 0; i < s.length; i++) { const c = s[i]!; const r = rows.at(-1)!; if (q) { if (c === '"' && s[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else if (c === '"') q = false; else r[r.length - 1] += c; } else if (c === '"') q = true; else if (c === ",") r.push(""); else if (c === "\n") rows.push([""]); else r[r.length - 1] += c; } rows.pop(); return rows; }
const db: Db = { async query<T>(sql: string, p: unknown[] = []) {
  const out = execFileSync("psql", [process.env.TEST_DATABASE_URL!, "-X", "-q", "--csv", "-v", "ON_ERROR_STOP=1"], { input: sql.replace(/\$(\d+)/g, (_, n) => lit(p[Number(n) - 1])) + ";", encoding: "utf8" });
  const [head, ...rows] = csv(out);
  return rows.map((r) => Object.fromEntries(head!.map((h, i) => [h, h === "recordings" ? r[i] === "t" : r[i]]))) as T[];
} };
async function api(path: string, body?: unknown, cookie = "", origin = "https://x.test") {
  const res = await handle(db, new Request(`https://x.test/api/${path}`, { method: body === undefined ? "GET" : "POST", headers: { cookie, origin, host: "x.test", "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) }));
  return { status: res.status, data: (await res.json()) as any, cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
}
const pw = "correct-horse-battery";

test("register, share with less rights, isolate tenants, revoke", async () => {
  assert.equal((await api("me")).status, 401);
  assert.equal((await api("register", { name: "A", organization: "O", email: "a@x.test", password: pw }, "", "https://evil.test")).status, 403);
  assert.equal((await api("register", { name: "A", organization: "O", email: "a@x.test", password: "short" })).data.error, "WEAK_PASSWORD");
  const a = await api("register", { name: "Ama O'Neil", organization: "Boutique", email: "A@x.test", password: pw });
  assert.equal(a.status, 201);
  assert.equal((await api("register", { name: "Z", organization: "Z", email: "a@x.test", password: pw })).status, 409);
  const b = await api("register", { name: "Bob", organization: "Other", email: "b@x.test", password: pw });
  await api("sites", { name: "Mvan" }, a.cookie);
  const site = (await api("me", undefined, a.cookie)).data.sites[0].id;
  assert.equal((await api("cameras", { siteId: site, name: "steal" }, b.cookie)).status, 403);
  await api("cameras", { siteId: site, name: "Entrée" }, a.cookie);
  await api("cameras", { siteId: site, name: "Caisse" }, a.cookie);
  const cam = (await api("me", undefined, a.cookie)).data.cameras[0].id;
  assert.equal((await api("me", undefined, b.cookie)).data.cameras.length, 0);
  assert.equal((await api("invitations", { cameraIds: [cam] }, b.cookie)).status, 403);
  const inv = (await api("invitations", { cameraIds: [cam], recordings: false }, a.cookie)).data.invite;
  assert.equal((await api("invitations/accept", { invite: inv }, a.cookie)).status, 400);
  const g = await api("register", { name: "Paul", email: "p@x.test", password: pw, invite: inv });
  assert.equal(g.status, 201);
  const seen = (await api("me", undefined, g.cookie)).data;
  assert.deepEqual([seen.organization, seen.cameras.length, seen.shared.length, seen.shared[0].recordings], [null, 0, 1, false]);
  assert.equal((await api("sites", { name: "x" }, g.cookie)).status, 403);
  assert.equal((await api("invitations/accept", { invite: inv }, b.cookie)).status, 400);
  const guest = (await api("me", undefined, a.cookie)).data.guests[0];
  assert.equal((await api("shares/revoke", { cameraId: cam, userId: guest.user_id }, b.cookie)).status, 403);
  assert.equal((await api("shares/revoke", { cameraId: cam, userId: guest.user_id }, a.cookie)).status, 200);
  assert.equal((await api("me", undefined, g.cookie)).data.shared.length, 0);
  await api("logout", {}, g.cookie);
  assert.equal((await api("me", undefined, g.cookie)).status, 401);
  assert.equal((await api("login", { email: "p@x.test", password: pw })).status, 200);
  let last = 0; for (let i = 0; i < 9; i++) last = (await api("login", { email: "b@x.test", password: "wrong-password" })).status;
  assert.equal(last, 429);
});
