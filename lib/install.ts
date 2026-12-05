export type Method = "qr" | "wireless" | "cable";
export type StepId = "site" | "box" | "power" | "method" | "reset" | "network" | "pair" | "connect" | "name" | "mount" | "test";
export function installSteps(method: Method): StepId[] {
  const all: StepId[] = ["site", "box", "power", "method", "reset", "network", "pair", "connect", "name", "mount", "test"];
  // A wired camera is not reset into pairing mode.
  return method === "cable" ? all.filter((s) => s !== "reset") : all;
}
