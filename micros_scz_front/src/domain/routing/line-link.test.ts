import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderDirectory } from '../../../lineas/render.ts';
import { parseRouteData } from './route-data.ts';
import { lineFragment, linkedRoutes } from './line-link.ts';

const data = readFileSync(new URL('../../../public/data/rutas_micro_scz.geojson', import.meta.url), 'utf8');
const { routes } = parseRouteData({ geoJsonText: data });

test('the static directory links each distinct label to all its directions on the map', () => {
  const template = readFileSync(new URL('../../../lineas/index.html', import.meta.url), 'utf8');
  const html = renderDirectory(template, data);
  const links = [...html.matchAll(/href="\/(#linea=[^"]+)"/g)].map(match => match[1]);
  assert.equal(links.length, new Set(routes.map(route => route.label)).size);
  assert.equal(links.length, new Set(links).size);
  assert.ok(html.includes(`id="count">${links.length}<`));
  assert.equal(html.match(/<svg class="trace"/g)?.length, links.length);
  assert.equal(html.match(/<polyline /g)?.length, routes.length);
  assert.doesNotMatch(html, /NaN|Infinity/);
  for (const hash of links) {
    const matches = linkedRoutes(routes, hash);
    assert.equal(new Set(matches.map(route => route.label)).size, 1);
    assert.equal(matches.length, routes.filter(route => route.label === matches[0].label).length);
  }
});

test('a route preview keeps both directions in one frame and readable as text', () => {
  const sample = {
    type: 'FeatureCollection',
    features: [1, 2].map(sentido => ({
      type: 'Feature', properties: { nombre: 'Linea 72', sentido },
      geometry: { type: 'LineString', coordinates: [[-63.19, -17.77], [-63.19, -17.79]] },
    })),
  };
  const html = renderDirectory('<!-- routes -->', JSON.stringify(sample));
  assert.match(html, /Ida\s+<span class="km">[^<]+ km/);
  assert.match(html, /Vuelta\s+<span class="km">[^<]+ km/);
  const paths = [...html.matchAll(/points="([\d, ]+)"/g)];
  assert.equal(paths.length, 2);
  assert.equal(paths[0][1], paths[1][1]);
  for (const point of paths[0][1].split(' ')) {
    const [x, y] = point.split(',').map(Number);
    assert.ok(x >= 0 && x <= 120 && y >= 0 && y <= 90);
  }
});

test('line links distinguish colors, numbers and unrecognized fragments', () => {
  assert.equal(lineFragment('Línea 14 Azul'), '#linea=14-azul');
  assert.deepEqual(linkedRoutes(routes, '#linea=14-azul').map(route => route.label),
    ['Línea 14 Azul', 'Línea 14 Azul']);
  assert.deepEqual(linkedRoutes(routes, '#linea=1').map(route => route.label), ['Línea 1', 'Línea 1']);
  for (const hash of ['', '#linea=', '#linea=desconocida', '#otro=1']) {
    assert.deepEqual(linkedRoutes(routes, hash), []);
  }
});
