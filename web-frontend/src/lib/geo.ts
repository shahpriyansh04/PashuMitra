export type LatLng = [number, number];

const EARTH_RADIUS_M = 6371008.8;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Area of a polygon on the globe, in hectares */
export function polygonAreaHectares(points: LatLng[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  points.forEach(([lat1, lng1], i) => {
    const [lat2, lng2] = points[(i + 1) % points.length];
    sum += rad(lng2 - lng1) * (2 + Math.sin(rad(lat1)) + Math.sin(rad(lat2)));
  });
  return Math.abs((sum * EARTH_RADIUS_M ** 2) / 2) / 10000;
}

export function distanceKm([lat1, lng1]: LatLng, [lat2, lng2]: LatLng): number {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return (2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a))) / 1000;
}
