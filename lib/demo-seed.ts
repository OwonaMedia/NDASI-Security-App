import type { Camera, CameraEvent, DemoData, EventType, Site, User } from "./types";

// Fictitious DEMO data only. IPs come from the documentation range 192.0.2.0/24.
export function createDemoData(): DemoData {
  const customers = [
    { id: "c1", name: "Demo Boutique Mfoundi" },
    { id: "c2", name: "Demo Logistique Wouri" },
    { id: "c3", name: "Demo Résidence Atlantique" },
  ];
  const sites: Site[] = [
    { id: "s1", customerId: "c1", name: "Yaoundé Centre" },
    { id: "s2", customerId: "c1", name: "Mvan" },
    { id: "s3", customerId: "c2", name: "Douala Akwa" },
    { id: "s4", customerId: "c2", name: "Entrepôt Douala Bonabéri" },
    { id: "s5", customerId: "c3", name: "Limbe" },
  ];
  const models = [["Hikvision", "DS-2CD2043"], ["Dahua", "IPC-HFW2431"], ["Reolink", "RLC-810A"], ["Uniview", "IPC2124"], ["Axis", "M2036-LE"]];
  const spots = ["Entrée", "Caisse", "Parking"];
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
  const types: EventType[] = ["MOTION", "PERSON", "CAMERA_OFFLINE", "CAMERA_ONLINE", "RECORDING_STARTED", "RECORDING_STOPPED", "STORAGE_WARNING", "SYSTEM_WARNING"];
  const events: CameraEvent[] = Array.from({ length: 40 }, (_, i) => ({
    id: `e${i + 1}`, cameraId: cameras[(i * 4) % cameras.length]!.id, type: types[i % types.length]!,
    at: new Date(Date.UTC(2026, 11, 4, 12) - i * 4 * 3600_000).toISOString(), acknowledged: i > 8,
  }));
  const users: User[] = [
    { id: "u-super", name: "Demo Super Admin", role: "SUPER_ADMIN" },
    { id: "u-admin", name: "Demo Admin", role: "ADMIN" },
    { id: "u-c1", name: "Demo Propriétaire", role: "CUSTOMER", customerId: "c1" },
    { id: "u-c2", name: "Demo Gérant", role: "CUSTOMER", customerId: "c2" },
    { id: "u-c3", name: "Demo Résidente", role: "CUSTOMER", customerId: "c3" },
    { id: "u-view", name: "Demo Agent de sécurité", role: "VIEWER", customerId: "c1", cameraIds: ["cam1", "cam2"] },
    { id: "u-inst", name: "Demo Installateur", role: "INSTALLER", siteIds: ["s3", "s5"] },
  ];
  return { customers, sites, users, cameras, events };
}
