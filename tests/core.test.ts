import { test } from "node:test";
import assert from "node:assert/strict";
import { createDemoData } from "../lib/demo-seed";
import { canAccessCamera, toPublicCamera, visibleCameras, visibleEvents } from "../lib/authz";
import { MockCameraProvider } from "../providers/camera-provider";

const d = createDemoData();
const user = (id: string) => d.users.find((u) => u.id === id)!;

test("seed meets minimum size", () => {
  assert.deepEqual([d.customers.length, d.sites.length, d.cameras.length], [3, 5, 15]);
  assert.ok(d.events.length >= 30);
  assert.ok(d.cameras.some((c) => c.status === "OFFLINE"));
});
test("tenant isolation for cameras and events", () => {
  for (const id of ["u-c1", "u-c2"]) {
    const u = user(id);
    assert.ok(visibleCameras(u, d).every((c) => c.customerId === u.customerId));
    const own = new Set(visibleCameras(u, d).map((c) => c.id));
    assert.ok(visibleEvents(u, d).every((e) => own.has(e.cameraId)));
  }
});
test("viewer sees only granted cameras, no admin actions, no IP", () => {
  const v = user("u-view");
  assert.deepEqual(visibleCameras(v, d).map((c) => c.id), ["cam1", "cam2"]);
  assert.equal(canAccessCamera(v, d.cameras[0]!, "configure"), false);
  assert.equal(canAccessCamera(v, d.cameras[0]!, "recordings"), false);
  assert.equal("ip" in toPublicCamera(v, d.cameras[0]!), false);
});
test("installer limited to assigned sites, no recordings", () => {
  const i = user("u-inst");
  assert.ok(visibleCameras(i, d).every((c) => ["s3", "s5"].includes(c.siteId)));
  assert.equal(canAccessCamera(i, visibleCameras(i, d)[0]!, "recordings"), false);
});
test("foreign camera is rejected", () => {
  assert.throws(() => toPublicCamera(user("u-c2"), d.cameras[0]!), /FORBIDDEN/);
});
test("mock provider is labelled demo and refuses offline streams", async () => {
  const p = new MockCameraProvider(d);
  assert.equal((await p.getStream("cam1")).kind, "demo");
  await assert.rejects(p.getStream(d.cameras.find((c) => c.status === "OFFLINE")!.id), /CAMERA_OFFLINE/);
  assert.deepEqual(await p.controlPTZ("cam1", "left"), { simulated: true });
});

import { addCamera, addSite } from "../lib/demo-actions";
test("creation respects tenant, role and validation", () => {
  assert.equal(addSite(d, user("u-c1"), "c1", "Bureau").sites.length, 6);
  assert.throws(() => addSite(d, user("u-c1"), "c2", "X"), /FORBIDDEN/);
  assert.throws(() => addCamera(d, user("u-view"), "s1", "X"), /FORBIDDEN/);
  assert.throws(() => addCamera(d, user("u-c2"), "s1", "X"), /FORBIDDEN/);
  assert.throws(() => addCamera(d, user("u-c1"), "s1", "  "), /INVALID_NAME/);
  assert.equal(addCamera(d, user("u-inst"), "s3", "Neuf").cameras.length, 16);
});

import { createTicket, visibleTickets } from "../lib/support";
import { clipFor } from "../lib/media";
import { existsSync } from "node:fs";
test("support tickets are tenant-isolated", () => {
  const all = [createTicket(user("u-c1"), "Aide")];
  assert.equal(visibleTickets(user("u-c2"), all).length, 0);
  assert.equal(visibleTickets(user("u-view"), all).length, 0);
  assert.equal(visibleTickets(user("u-admin"), all).length, 1);
  assert.throws(() => createTicket(user("u-view"), "x"), /FORBIDDEN/);
});
test("every demo camera has footage and a poster", () => {
  for (const c of d.cameras) for (const ext of ["mp4", "jpg"]) assert.ok(existsSync(`public/demo/${clipFor(c.id)}.${ext}`));
});

import { inviteUser, register, removeUser, shareCamera } from "../lib/ops";
test("registration creates an empty, isolated account", () => {
  const r = register(d, "Ama", "Boutique", "Mvan", 77);
  const u = r.data.users.find((x) => x.id === r.userId)!;
  assert.equal(visibleCameras(u, r.data).length, 0);
  assert.throws(() => register(d, " ", "x", "y"), /INVALID_NAME/);
});
test("invitations stay inside the tenant and respect recording rights", () => {
  const owner = user("u-c1");
  assert.throws(() => inviteUser(d, owner, "X", ["cam7"], true), /FORBIDDEN/);
  assert.throws(() => inviteUser(d, user("u-view"), "X", [], true), /FORBIDDEN/);
  const next = inviteUser(d, owner, "Paul", ["cam1"], true, 5);
  const p = next.users.at(-1)!;
  assert.equal(canAccessCamera(p, d.cameras[0]!, "recordings"), true);
  assert.equal(canAccessCamera(p, d.cameras[0]!, "configure"), false);
  assert.throws(() => removeUser(next, user("u-c2"), p.id), /FORBIDDEN/);
  const revoked = shareCamera(next, owner, p.id, "cam1", false);
  assert.equal(visibleCameras(revoked.users.at(-1)!, revoked).length, 0);
  assert.throws(() => shareCamera(next, owner, p.id, "cam7", true), /FORBIDDEN/);
  assert.throws(() => shareCamera(next, user("u-view"), p.id, "cam2", true), /FORBIDDEN/);
});

import { paginate } from "../lib/wall";
test("camera wall paging", () => {
  const six = [1, 2, 3, 4, 5, 6];
  assert.deepEqual(paginate(six, "4", 1), { pages: 2, page: 1, items: [5, 6] });
  assert.equal(paginate(six, "list", 3).items.length, 6);
  assert.equal(paginate(six, "1", 99).page, 5);
  assert.equal(paginate([], "9", 0).pages, 1);
});

import { installSteps } from "../lib/install";
test("installation steps depend on the method", () => {
  assert.equal(installSteps("qr").length, 11);
  assert.ok(!installSteps("cable").includes("reset"));
});

import { removeCamera, removeSite } from "../lib/demo-actions";
import { atLimit } from "../lib/plans";
import { alerts, canDetect, localDay, makeEvent, newCameraId } from "../lib/sim";
import { DEFAULT_CONFIG } from "../lib/config";
test("history is anchored to now and offline cameras stay silent", () => {
  const now = Date.UTC(2030, 0, 10, 8);
  const x = createDemoData(now);
  assert.ok(x.events.every((e) => Date.parse(e.at) < now));
  assert.ok(now - Date.parse(x.events[0]!.at) < 3600_000);
  const off = new Set(x.cameras.filter((c) => c.status === "OFFLINE").map((c) => c.id));
  assert.ok(x.events.filter((e) => off.has(e.cameraId)).every((e) => e.type === "CAMERA_OFFLINE"));
});
test("alerts follow site mode and camera settings", () => {
  const noon = "2026-12-05T11:00:00Z", night = "2026-12-05T22:00:00Z";
  assert.equal(alerts("MOTION", noon, "away", DEFAULT_CONFIG, true), true);
  assert.equal(alerts("MOTION", noon, "home", DEFAULT_CONFIG, true), false);
  assert.equal(alerts("PERSON", noon, "home", DEFAULT_CONFIG, true), true);
  assert.equal(alerts("MOTION", noon, "night", DEFAULT_CONFIG, true), false);
  assert.equal(alerts("MOTION", night, "night", DEFAULT_CONFIG, true), true);
  assert.equal(alerts("MOTION", noon, "off", DEFAULT_CONFIG, true), false);
  assert.equal(alerts("MOTION", noon, "away", { ...DEFAULT_CONFIG, notify: "night" }, true), false);
  assert.equal(alerts("CAMERA_OFFLINE", noon, "off", DEFAULT_CONFIG, true), true);
  assert.equal(alerts("MOTION", noon, "away", DEFAULT_CONFIG, false), false);
  assert.equal(canDetect(d.cameras[0]!, { ...DEFAULT_CONFIG, privacy: true }), false);
  assert.equal(makeEvent("cam1", "MOTION", "off").recorded, false);
  assert.equal(localDay("2026-12-05T23:30:00Z"), "2026-12-06");
});
test("removal is tenant-safe and cleans up shares", () => {
  assert.throws(() => removeCamera(d, user("u-c2"), "cam1"), /FORBIDDEN/);
  assert.throws(() => removeCamera(d, user("u-view"), "cam1"), /FORBIDDEN/);
  const x = removeCamera(d, user("u-c1"), "cam1");
  assert.ok(!x.events.some((e) => e.cameraId === "cam1"));
  assert.deepEqual(x.users.find((u) => u.id === "u-view")!.cameraIds, ["cam2"]);
  assert.throws(() => removeSite(d, user("u-c1"), "s1"), /SITE_NOT_EMPTY/);
});
test("plan limits and footage matching the camera name", () => {
  assert.equal(atLimit(2, 0), true); assert.equal(atLimit(6, 1), false); assert.equal(atLimit(99, 3), false);
  assert.match(clipFor(newCameraId("Parking", 1000)), /car/);
  assert.match(clipFor(newCameraId("Counter", 1000)), /store|worker/);
  assert.match(clipFor(newCameraId("Entrance", 1000)), /people|person-detection/);
});
