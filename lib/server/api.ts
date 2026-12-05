import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export interface Db { query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> }
class Fail extends Error { constructor(public status: number, code: string) { super(code); } }
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const token = () => randomBytes(32).toString("base64url");
const derive = (pw: string, salt: string) => new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string) { const salt = randomBytes(16).toString("hex"); return `${salt}:${(await derive(pw, salt)).toString("hex")}`; }
async function verifyPassword(pw: string, stored: string) { const [salt, key] = stored.split(":"); return timingSafeEqual(await derive(pw, salt!), Buffer.from(key!, "hex")); }

function text(v: unknown, max = 60) { if (typeof v !== "string" || !v.trim() || v.trim().length > max) throw new Fail(400, "INVALID_INPUT"); return v.trim(); }
function uuid(v: unknown) { if (typeof v !== "string" || !/^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)) throw new Fail(400, "INVALID_INPUT"); return v; }
function mail(v: unknown) { const m = text(v, 200).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) throw new Fail(400, "INVALID_EMAIL"); return m; }
function password(v: unknown) { if (typeof v !== "string" || v.length < 10 || v.length > 200) throw new Fail(400, "WEAK_PASSWORD"); return v; }

async function limit(db: Db, key: string, max: number) {
  const [r] = await db.query<{ n: string }>("WITH a AS (INSERT INTO attempts (key) VALUES ($1) RETURNING 1) SELECT count(*) AS n FROM attempts WHERE key = $1 AND at > now() - interval '15 minutes'", [key]);
  if (Number(r!.n) >= max) throw new Fail(429, "TOO_MANY_ATTEMPTS");
}
const audit = (db: Db, userId: string, action: string) => db.query("INSERT INTO audit_logs (user_id, action) VALUES ($1, $2)", [userId, action]);
async function startSession(db: Db, userId: string) {
  const t = token();
  await db.query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '7 days')", [sha(t), userId]);
  return `session=${t}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`;
}
/** Redeems a single-use invitation in one atomic statement. */
async function redeem(db: Db, invite: string, userId: string) {
  const rows = await db.query(
    `WITH i AS (UPDATE invitations SET used_at = now() WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
       AND organization_id NOT IN (SELECT id FROM organizations WHERE owner_id = $2) RETURNING camera_ids, recordings),
     s AS (INSERT INTO camera_shares (camera_id, user_id, recordings) SELECT c.id, $2, i.recordings FROM i JOIN cameras c ON c.id = ANY(i.camera_ids)
       ON CONFLICT (camera_id, user_id) DO UPDATE SET recordings = EXCLUDED.recordings RETURNING 1)
     SELECT 1 AS ok FROM i`, [sha(invite), userId]);
  if (!rows.length) throw new Fail(400, "INVITE_INVALID");
  await audit(db, userId, "invite.accept");
}
async function inviteOpen(db: Db, invite: string) {
  const r = await db.query("SELECT 1 AS ok FROM invitations WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()", [sha(invite)]);
  if (!r.length) throw new Fail(400, "INVITE_INVALID");
}

async function overview(db: Db, userId: string, name: string) {
  const [org] = await db.query<{ id: string; name: string }>("SELECT id, name FROM organizations WHERE owner_id = $1", [userId]);
  const sites = org ? await db.query("SELECT id, name FROM sites WHERE organization_id = $1 ORDER BY created_at", [org.id]) : [];
  const cameras = org ? await db.query("SELECT c.id, c.name, s.name AS site FROM cameras c JOIN sites s ON s.id = c.site_id WHERE s.organization_id = $1 ORDER BY c.created_at", [org.id]) : [];
  const shared = await db.query("SELECT c.id, c.name, s.name AS site, o.name AS owner, h.recordings FROM camera_shares h JOIN cameras c ON c.id = h.camera_id JOIN sites s ON s.id = c.site_id JOIN organizations o ON o.id = s.organization_id WHERE h.user_id = $1 ORDER BY c.created_at", [userId]);
  const guests = org ? await db.query("SELECT u.id AS user_id, u.name, u.email, c.id AS camera_id, c.name AS camera, h.recordings FROM camera_shares h JOIN users u ON u.id = h.user_id JOIN cameras c ON c.id = h.camera_id JOIN sites s ON s.id = c.site_id WHERE s.organization_id = $1 ORDER BY u.name, c.name", [org.id]) : [];
  return { user: { name }, organization: org?.name ?? null, sites, cameras, shared, guests };
}

export async function handle(db: Db, req: Request): Promise<Response> {
  const json = (body: unknown, status = 200, cookie?: string) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...(cookie ? { "set-cookie": cookie } : {}) } });
  try {
    const url = new URL(req.url);
    const route = `${req.method} ${url.pathname.replace(/^\/api\//, "")}`;
    let body: Record<string, unknown> = {};
    if (req.method !== "GET") {
      // CSRF protection: state changes only from our own origin with a JSON body.
      const origin = req.headers.get("origin");
      if (!origin || new URL(origin).host !== (req.headers.get("host") ?? url.host) || !req.headers.get("content-type")?.startsWith("application/json")) throw new Fail(403, "BAD_ORIGIN");
      const raw = await req.text();
      if (raw.length > 5000) throw new Fail(413, "TOO_LARGE");
      try { body = JSON.parse(raw || "{}") ?? {}; } catch { throw new Fail(400, "INVALID_INPUT"); }
    }
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

    if (route === "POST register") {
      await limit(db, `register:${ip}`, 20);
      const email = mail(body.email), name = text(body.name), pw = password(body.password);
      const invite = body.invite ? text(body.invite, 100) : null;
      const org = invite ? null : text(body.organization);
      if (invite) await inviteOpen(db, invite);
      const [u] = await db.query<{ id: string }>(
        `WITH u AS (INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id),
         o AS (INSERT INTO organizations (owner_id, name) SELECT id, $4 FROM u WHERE $4::text IS NOT NULL RETURNING 1)
         SELECT id FROM u`, [email, name, await hashPassword(pw), org]);
      if (!u) throw new Fail(409, "EMAIL_TAKEN");
      if (invite) await redeem(db, invite, u.id);
      await audit(db, u.id, "register");
      return json({ ok: true }, 201, await startSession(db, u.id));
    }
    if (route === "POST login") {
      const email = mail(body.email);
      await limit(db, `login:${ip}`, 30); await limit(db, `login:${email}`, 8);
      const [u] = await db.query<{ id: string; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = $1", [email]);
      const ok = typeof body.password === "string" && body.password.length <= 200 && (u ? await verifyPassword(body.password, u.password_hash) : (await hashPassword(body.password), false));
      if (!u || !ok) throw new Fail(401, "BAD_CREDENTIALS");
      return json({ ok: true }, 200, await startSession(db, u.id));
    }

    const session = /(?:^|;\s*)session=([\w-]+)/.exec(req.headers.get("cookie") ?? "")?.[1];
    const [me] = session ? await db.query<{ id: string; name: string }>("SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()", [sha(session)]) : [];
    if (!me) throw new Fail(401, "NOT_SIGNED_IN");

    if (route === "GET me") return json(await overview(db, me.id, me.name));
    if (route === "POST logout") { await db.query("DELETE FROM sessions WHERE token_hash = $1", [sha(session!)]); return json({ ok: true }, 200, "session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"); }
    if (route === "POST invitations/accept") { await redeem(db, text(body.invite, 100), me.id); return json({ ok: true }); }
    if (route === "POST shares/leave") { await db.query("DELETE FROM camera_shares WHERE user_id = $1 AND camera_id = $2", [me.id, uuid(body.cameraId)]); return json({ ok: true }); }

    // Everything below is reserved for the owner of an organisation.
    const [org] = await db.query<{ id: string }>("SELECT id FROM organizations WHERE owner_id = $1", [me.id]);
    if (!org) throw new Fail(403, "FORBIDDEN");
    const own = async (ids: string[]) => {
      const r = await db.query("SELECT c.id FROM cameras c JOIN sites s ON s.id = c.site_id WHERE s.organization_id = $1 AND c.id = ANY($2::uuid[])", [org.id, ids]);
      if (!ids.length || r.length !== new Set(ids).size) throw new Fail(403, "FORBIDDEN");
    };
    if (route === "POST sites") { await db.query("INSERT INTO sites (organization_id, name) VALUES ($1, $2)", [org.id, text(body.name)]); return json({ ok: true }, 201); }
    if (route === "POST cameras") {
      const r = await db.query("INSERT INTO cameras (site_id, name) SELECT id, $3 FROM sites WHERE id = $1 AND organization_id = $2 RETURNING id", [uuid(body.siteId), org.id, text(body.name)]);
      if (!r.length) throw new Fail(403, "FORBIDDEN");
      await audit(db, me.id, "camera.create"); return json({ ok: true }, 201);
    }
    if (route === "POST invitations") {
      const ids = Array.isArray(body.cameraIds) ? body.cameraIds.slice(0, 50).map(uuid) : [];
      await own(ids);
      const t = token();
      await db.query("INSERT INTO invitations (token_hash, organization_id, camera_ids, recordings, expires_at) VALUES ($1, $2, $3::uuid[], $4, now() + interval '7 days')", [sha(t), org.id, ids, body.recordings === true]);
      await audit(db, me.id, "invite.create"); return json({ invite: t }, 201);
    }
    if (route === "POST shares/revoke") {
      const cameraId = uuid(body.cameraId); await own([cameraId]);
      await db.query("DELETE FROM camera_shares WHERE camera_id = $1 AND user_id = $2", [cameraId, uuid(body.userId)]);
      // Open invitations containing this camera are withdrawn as well.
      await db.query("UPDATE invitations SET used_at = now() WHERE organization_id = $1 AND $2::uuid = ANY(camera_ids) AND used_at IS NULL", [org.id, cameraId]);
      await audit(db, me.id, "share.revoke"); return json({ ok: true });
    }
    throw new Fail(404, "NOT_FOUND");
  } catch (e) {
    if (e instanceof Fail) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: "SERVER_ERROR" }, 500);
  }
}
