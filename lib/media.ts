/** Licensed sample footage for the demo (see public/demo/ATTRIBUTION.md). */
const BY_SPOT = [
  ["people-detection", "one-by-one-person-detection"], // entrance
  ["store-aisle-detection", "worker-zone-detection"], // counter / floor
  ["car-detection", "person-bicycle-car-detection"], // parking
];
export function clipFor(cameraId: string): string {
  const n = Math.max(0, (Number(cameraId.replace(/\D/g, "")) || 1) - 1);
  return BY_SPOT[n % 3]![Math.floor(n / 3) % 2]!;
}
export const videoSrc = (id: string) => `/demo/${clipFor(id)}.mp4`;
export const posterSrc = (id: string) => `/demo/${clipFor(id)}.jpg`;
