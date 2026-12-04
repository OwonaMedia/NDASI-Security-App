import { posterSrc, videoSrc } from "../lib/media";
import type { Camera, CameraEvent, CameraStatus, DemoData } from "../lib/types";

export interface Capabilities { ptz: boolean; audio: boolean; snapshot: boolean }
export type Stream = { kind: "demo"; label: "DEMO"; src: string } | { kind: "livekit"; room: string };
export type PtzCommand = "left" | "right" | "up" | "down" | "zoomIn" | "zoomOut";

export interface CameraProvider {
  discover(): Promise<Camera[]>;
  connect(id: string): Promise<void>;
  disconnect(id: string): Promise<void>;
  getStatus(id: string): Promise<CameraStatus>;
  getStream(id: string): Promise<Stream>;
  getSnapshot(id: string): Promise<string>;
  getCapabilities(id: string): Promise<Capabilities>;
  getEvents(id: string): Promise<CameraEvent[]>;
  controlPTZ(id: string, cmd: PtzCommand): Promise<{ simulated: boolean }>;
  configureRecording(id: string, mode: "off" | "continuous" | "motion"): Promise<{ simulated: boolean }>;
}

/** Simulation for the demo. Never talks to real hardware. */
export class MockCameraProvider implements CameraProvider {
  private connected = new Set<string>();
  constructor(private data: DemoData) {}
  private find(id: string): Camera {
    const c = this.data.cameras.find((x) => x.id === id);
    if (!c) throw new Error("NOT_FOUND");
    return c;
  }
  async discover() { return this.data.cameras; }
  async connect(id: string) { this.find(id); this.connected.add(id); }
  async disconnect(id: string) { this.connected.delete(id); }
  async getStatus(id: string) { return this.find(id).status; }
  async getStream(id: string): Promise<Stream> {
    if (this.find(id).status === "OFFLINE") throw new Error("CAMERA_OFFLINE");
    return { kind: "demo", label: "DEMO", src: videoSrc(id) };
  }
  async getSnapshot(id: string) { this.find(id); return posterSrc(id); }
  async getCapabilities(id: string) { return { ptz: this.find(id).protocol === "ONVIF", audio: false, snapshot: true }; }
  async getEvents(id: string) { return this.data.events.filter((e) => e.cameraId === id); }
  async controlPTZ(id: string, _cmd: PtzCommand) { this.find(id); return { simulated: true }; }
  async configureRecording(id: string, _mode: "off" | "continuous" | "motion") { this.find(id); return { simulated: true }; }
}
