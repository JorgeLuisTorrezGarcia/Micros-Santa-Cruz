import type { Coordinates } from '../../domain/geo.ts';
import type { POIItem } from '../../domain/places.ts';

const SCZ_LANDMARKS: Record<string, Coordinates> = {
  'el cristo': [-63.1818, -17.7695],
  'cristo redentor': [-63.1818, -17.7695],
  'plaza 24 de septiembre': [-63.1821, -17.7833],
  'plaza principal': [-63.1821, -17.7833],
  'centro': [-63.1821, -17.7833],
  'parque urbano': [-63.1706, -17.7885],
  'uagrm': [-63.1912, -17.7758],
  'la gabriel': [-63.1912, -17.7758],
  'campus': [-63.1912, -17.7758],
  'ventura': [-63.1992, -17.755],
  'ventura mall': [-63.1992, -17.755],
  'las brisas': [-63.1793, -17.7516],
  'ramada': [-63.1925, -17.794],
  'mercado la ramada': [-63.1925, -17.794],
  'pozos': [-63.1765, -17.7788],
  'mercado los pozos': [-63.1765, -17.7788],
  'mutualista': [-63.163, -17.769],
  'mercado mutualista': [-63.163, -17.769],
  'terminal bimodal': [-63.1615, -17.7925],
  'bimodal': [-63.1615, -17.7925],
  'aeropuerto el trompillo': [-63.18, -17.808],
  'cine center': [-63.174, -17.797],
};

export function resolveLocation(name: string, pois: POIItem[]): { coords: Coordinates; label: string } | null {
  if (!name) return null;
  const q = name.toLowerCase().trim();

  // Check landmarks map
  for (const [key, coords] of Object.entries(SCZ_LANDMARKS)) {
    if (q.includes(key) || key.includes(q)) {
      return { coords, label: name };
    }
  }

  // Check POIs list
  const matchedPOI =
    pois.find((p) => p.name.toLowerCase() === q) ||
    pois.find((p) => p.name.toLowerCase().includes(q) || q.includes(p.name.toLowerCase())) ||
    pois.find((p) => p.dir && (p.dir.toLowerCase().includes(q) || q.includes(p.dir.toLowerCase())));

  if (matchedPOI) {
    return { coords: [matchedPOI.lon, matchedPOI.lat], label: matchedPOI.name };
  }

  // Fallback to center of Santa Cruz
  return { coords: [-63.1821, -17.7833], label: name };
}
