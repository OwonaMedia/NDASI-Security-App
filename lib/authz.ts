import type { Camera, CameraEvent, DemoData, User } from "./types";

export type Action = "view" | "recordings" | "configure" | "create";
const isStaff = (u: User) => u.role === "SUPER_ADMIN" || u.role === "ADMIN";

/** Deny by default. Must be evaluated on the server for every request. */
export function canAccessCamera(user: User, camera: Camera, action: Action): boolean {
  if (isStaff(user)) return true;
  switch (user.role) {
    case "CUSTOMER": return !!user.customerId && user.customerId === camera.customerId;
    case "VIEWER": return (action === "view" || (action === "recordings" && !!user.recordings)) && user.customerId === camera.customerId && !!user.cameraIds?.includes(camera.id);
    case "INSTALLER": return action !== "recordings" && !!user.siteIds?.includes(camera.siteId);
    default: return false;
  }
}
export const visibleCameras = (user: User, data: DemoData) => data.cameras.filter((c) => canAccessCamera(user, c, "view"));
export function visibleEvents(user: User, data: DemoData): CameraEvent[] {
  const ids = new Set(visibleCameras(user, data).map((c) => c.id));
  return data.events.filter((e) => ids.has(e.cameraId));
}
/** Browser-safe representation: IP only for users allowed to configure the camera. */
export function toPublicCamera(user: User, camera: Camera): Omit<Camera, "ip"> & { ip?: string } {
  if (!canAccessCamera(user, camera, "view")) throw new Error("FORBIDDEN");
  const { ip, ...rest } = camera;
  return canAccessCamera(user, camera, "configure") ? { ...rest, ip } : rest;
}
