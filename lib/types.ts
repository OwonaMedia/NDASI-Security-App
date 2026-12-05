export type Role = "SUPER_ADMIN" | "ADMIN" | "CUSTOMER" | "VIEWER" | "INSTALLER";
export interface User { id: string; name: string; role: Role; customerId?: string; cameraIds?: string[]; recordings?: boolean; siteIds?: string[] }
export interface Customer { id: string; name: string }
export interface Site { id: string; customerId: string; name: string }
export type CameraStatus = "ONLINE" | "OFFLINE";
export interface Camera { id: string; customerId: string; siteId: string; name: string; manufacturer: string; model: string; serial: string; ip: string; resolution: string; protocol: "RTSP" | "ONVIF"; status: CameraStatus }
export type EventType = "MOTION" | "PERSON" | "CAMERA_OFFLINE" | "CAMERA_ONLINE" | "RECORDING_STARTED" | "RECORDING_STOPPED" | "STORAGE_WARNING" | "SYSTEM_WARNING";
export interface CameraEvent { id: string; cameraId: string; type: EventType; at: string; acknowledged: boolean; recorded?: boolean }
export interface DemoData { customers: Customer[]; sites: Site[]; users: User[]; cameras: Camera[]; events: CameraEvent[] }
