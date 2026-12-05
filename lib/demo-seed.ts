import type { Camera, CameraEvent, DemoData, EventType, Site, User } from "./types";

// Fictitious DEMO data only. IPs come from the documentation range 192.0.2.0/24.
/** `now` anchors the fictitious history; the default keeps tests deterministic. */
export function createDemoData(now = Date.UTC(2026, 11, 4, 12)): DemoData {
  const customers = [
    { id: "c1", name: "Demo Mfoundi Shop" },
    { id: "c2", name: "Demo Wouri Logistics" },
    { id: "c3", name: "Demo Atlantic Residence" },
  ];
  const sites: Site[] = [
    { id: "s1", customerId: "c1", name: "Yaoundé Centre" },
    { id: "s2", customerId: "c1", name: "Mvan" },
    { id: "s3", customerId: "c2", name: "Douala Akwa" },
    { id: "s4", customerId: "c2", name: "Douala Bonabéri Warehouse" },
    { id: "s5", customerId: "c3", name: "Limbe" },
  ];
  const models = [["Hikvision", "DS-2CD2043"], ["Dahua", "IPC-HFW2431"], ["Reolink", "RLC-810A"], ["Uniview", "IPC2124"], ["Axis", "M2036-LE"]];
  const spots = ["Entrance", "Counter", "Parking"];
  const cameras: Camera[] = sites.flatMap((site, s) => spots.map((spot, i) => {
    const n = s * 3 + i;
    const [manufacturer, model] = models[n % models.length]!;
    return {
      id: `cam${n + 1}`, customerId: site.customerId, siteId: site.id, name: `${spot} – ${site.name}`,
      manufacturer: manufacturer!, model: model!, serial: `DEMO-${String(n + 1).padStart(4, "0")}`,
      ip: `192.0.2.${n + 10}`, resolution: n % 2 ? "1920x1080" : "2560x1440",
      protocol: n % 3 ? "RTSP" : "ONVIF", status: n % 7 === 6 ? "OFFLINE" : "ONLINE",
    };
  }));
  const types: EventType[] = ["MOTION", "PERSON", "MOTION", "RECORDING_STARTED", "PERSON", "MOTION", "RECORDING_STOPPED", "MOTION", "PERSON", "SYSTEM_WARNING", "MOTION", "STORAGE_WARNING"];
  const online = cameras.filter((c) => c.status === "ONLINE");
  // Irregular gaps, newest first; offline cameras only report that they went offline.
  const history: CameraEvent[] = Array.from({ length: 40 }, (_, i) => ({
    id: `e${i + 1}`, cameraId: online[(i * 4 + Math.floor(i / 5)) % online.length]!.id, type: types[i % types.length]!,
    at: new Date(now - (6 + i * 211 + ((i * i * 37) % 97)) * 60_000 - ((i * 13) % 60) * 1000).toISOString(), acknowledged: i > 5,
  }));
  const outages: CameraEvent[] = cameras.filter((c) => c.status === "OFFLINE").map((c, i) => ({
    id: `off${c.id}`, cameraId: c.id, type: "CAMERA_OFFLINE", at: new Date(now - (95 + i * 140) * 60_000).toISOString(), acknowledged: false,
  }));
  const events = [...history, ...outages].sort((a, b) => b.at.localeCompare(a.at));
  const users: User[] = [
    { id: "u-super", name: "Demo Super Admin", role: "SUPER_ADMIN" },
    { id: "u-admin", name: "Demo Admin", role: "ADMIN" },
    { id: "u-c1", name: "Demo Owner", role: "CUSTOMER", customerId: "c1" },
    { id: "u-c2", name: "Demo Manager", role: "CUSTOMER", customerId: "c2" },
    { id: "u-c3", name: "Demo Resident", role: "CUSTOMER", customerId: "c3" },
    { id: "u-view", name: "Demo Security Guard", role: "VIEWER", customerId: "c1", cameraIds: ["cam1", "cam2"] },
    { id: "u-inst", name: "Demo Installer", role: "INSTALLER", siteIds: ["s3", "s5"] },
  ];
  return { customers, sites, users, cameras, events };
}
