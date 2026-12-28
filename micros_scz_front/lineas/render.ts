import { lineString, simplify } from '@turf/turf';
import { parseRouteData } from '../src/domain/routing/route-data.ts';
import { lineFragment } from '../src/domain/routing/line-link.ts';
import { sortRoutesByLineNumber } from '../src/domain/routing/route-order.ts';
import type { RouteItem } from '../src/domain/transit.ts';

const km = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 });

function escapeText(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

// Fit both directions to the same north-up frame. Simplify in pixels, never on the map data.
function routePreview(group: RouteItem[]) {
  const west = Math.min(...group.map(route => route.bbox[0]));
  const south = Math.min(...group.map(route => route.bbox[1]));
  const east = Math.max(...group.map(route => route.bbox[2]));
  const north = Math.max(...group.map(route => route.bbox[3]));
  const midLat = (south + north) / 2;
  const midLon = (west + east) / 2;
  const lonFactor = Math.cos(midLat * Math.PI / 180);
  const scale = Math.min(110 / ((east - west) * lonFactor), 80 / (north - south));
  if (!Number.isFinite(scale)) return '';

  const paths = group.map(route => {
    const pixels = route.coordinates.map(([lon, lat]) => [
      60 + (lon - midLon) * lonFactor * scale,
      45 + (midLat - lat) * scale,
    ]);
    const simplified = simplify(lineString(pixels), { tolerance: 0.85, highQuality: true });
    const points = simplified.geometry.coordinates.map(([x, y]) => Math.round(x) + ',' + Math.round(y));
    const direction = route.direction === 1 ? 'outbound' : 'inbound';
    return `<polyline class="${direction}" points="${points.join(' ')}"/>`;
  });
  return `<svg class="trace" viewBox="0 0 120 90" aria-hidden="true">${paths.reverse().join('')}</svg>`;
}

// Run in Vite only. The directory needs neither the map bundle nor the raw GeoJSON.
export function renderDirectory(template: string, geoJsonText: string) {
  const { routes } = parseRouteData({ geoJsonText });
  const lines = new Map<string, RouteItem[]>();
  for (const route of sortRoutesByLineNumber(routes)) {
    const fragment = lineFragment(route.label);
    const group = lines.get(fragment) ?? [];
    if (group.length && group[0].label !== route.label) {
      throw new Error(`Dos líneas comparten el enlace ${fragment}`);
    }
    group.push(route);
    lines.set(fragment, group);
  }

  const items = Array.from(lines, ([fragment, group]) => {
    const distances = group.map(route => {
      const outbound = route.direction === 1;
      return `<span class="distance ${outbound ? 'outbound' : 'inbound'}">
        <svg aria-hidden="true"><use href="#arrow"/></svg>${outbound ? 'Ida' : 'Vuelta'}
        <span class="km">${km.format(route.totalDistanceMeters / 1000)} km</span>
      </span>`;
    });
    return `<li><a href="/${fragment}">
      <strong>${escapeText(group[0].label)}</strong>
      <span class="distances">${distances.join('')}</span>
      ${routePreview(group)}
      <svg class="open" aria-hidden="true"><use href="#open"/></svg>
    </a></li>`;
  });
  return template.replace('<!-- count -->', String(lines.size))
    .replace('<!-- routes -->', () => items.join('\n'));
}
