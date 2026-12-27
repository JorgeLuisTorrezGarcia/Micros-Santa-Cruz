import assert from 'node:assert/strict';
import test from 'node:test';
import { createDraft, emptyLocation, toPayload, withPickedLocation } from './businessDraft.ts';

test('a map selection follows the branch key after a middle row is removed', () => {
  const initial = createDraft(null);
  const draft = {
    ...initial,
    locations: [...initial.locations, emptyLocation('branch-2')],
  };
  const updated = withPickedLocation(draft, 'branch-2', [-63.1770088, -17.7701231]);
  assert.equal(updated.locations[0], draft.locations[0]);
  assert.equal(updated.locations[1].lon, '-63.177009');
  assert.equal(updated.locations[1].lat, '-17.770123');
  assert.equal(draft.locations[1].lat, '');
  assert.deepEqual(withPickedLocation(draft, 'removed', [0, 0]), draft);
});

test('the business payload keeps decimal coordinates and strips UI keys and blank tags', () => {
  const draft = withPickedLocation(createDraft(null), 'primary', [-63.18, -17.78]);
  const payload = toPayload({
    ...draft,
    name: '  Taller  ',
    offers: [{ key: 'offer-7', name: ' Reparación ', type: 'service', tags: ' bicis, ,ruedas ' }],
  });
  assert.equal(payload.name, 'Taller');
  assert.equal(payload.websiteUrl, null);
  assert.deepEqual(payload.locations, [{ name: null, lat: -17.78, lon: -63.18, addressDir: null }]);
  assert.deepEqual(payload.offers, [{ name: 'Reparación', type: 'service', tags: ['bicis', 'ruedas'] }]);
});
