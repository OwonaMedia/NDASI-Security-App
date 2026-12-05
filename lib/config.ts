export interface CamConfig { sensitivity: number; zone: string; privacy: boolean; notify: string; quality: string }
export const DEFAULT_CONFIG: CamConfig = { sensitivity: 50, zone: "all", privacy: false, notify: "always", quality: "auto" };
