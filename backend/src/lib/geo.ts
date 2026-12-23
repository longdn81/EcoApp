const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function randomPointInRadiusKm(
  lat: number,
  lng: number,
  minKm: number,
  maxKm: number
): { latitude: number; longitude: number } {
  const distanceKm = minKm + Math.random() * Math.max(0.05, maxKm - minKm);
  const bearing = Math.random() * 2 * Math.PI;
  const deltaLat = (distanceKm * Math.cos(bearing)) / 111.32;
  const cosLat = Math.max(0.01, Math.cos(toRadians(lat)));
  const deltaLng = (distanceKm * Math.sin(bearing)) / (111.32 * cosLat);
  return {
    latitude: Number((lat + deltaLat).toFixed(6)),
    longitude: Number((lng + deltaLng).toFixed(6)),
  };
}
