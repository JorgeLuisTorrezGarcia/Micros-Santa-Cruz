import test from 'node:test';
import assert from 'node:assert/strict';
import { createBusinessSchema } from './db/validation.ts';
import { matchesBusinessSearch } from './utils/business-search.ts';

const validBusiness = {
  name: 'Tienda Central',
  category: 'Ropa y moda',
  description: 'Ropa y accesorios.',
  websiteUrl: 'https://example.com',
  phone: null,
  locations: [
    {
      name: 'Sucursal Centro',
      lat: -17.7833,
      lon: -63.1821,
      addressDir: 'Centro de Santa Cruz',
    },
  ],
  offers: [
    { name: 'Camisa formal', type: 'product', tags: ['hombre', 'ropa', 'elegante'] },
    { name: 'Corte de cabello', type: 'service', tags: ['barbería', 'hombre'] },
  ],
};

test('business profile accepts approved categories and HTTPS links', () => {
  const parsed = createBusinessSchema.safeParse(validBusiness);

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.locations.length, 1);
    assert.equal(parsed.data.websiteUrl, 'https://example.com');
    assert.equal(parsed.data.offers.length, 2);
  }
});

test('business profile rejects insecure links and coordinates outside Santa Cruz', () => {
  const insecureLink = createBusinessSchema.safeParse({
    ...validBusiness,
    websiteUrl: 'http://example.com',
  });
  const invalidCoordinates = createBusinessSchema.safeParse({
    ...validBusiness,
    locations: [{ ...validBusiness.locations[0], lat: 0 }],
  });

  assert.equal(insecureLink.success, false);
  assert.equal(invalidCoordinates.success, false);
});

test('business profile requires at least one location and a controlled category', () => {
  const missingLocation = createBusinessSchema.safeParse({
    ...validBusiness,
    locations: [],
  });
  const invalidCategory = createBusinessSchema.safeParse({
    ...validBusiness,
    category: 'Zapatos para hombre',
  });

  assert.equal(missingLocation.success, false);
  assert.equal(invalidCategory.success, false);
});

test('business offers allow only products or services with bounded labels and tags', () => {
  const invalidType = createBusinessSchema.safeParse({
    ...validBusiness,
    offers: [{ name: 'Camisa', type: 'stock', tags: ['ropa'] }],
  });
  const tooManyTags = createBusinessSchema.safeParse({
    ...validBusiness,
    offers: [
      {
        name: 'Camisa',
        type: 'product',
        tags: Array.from({ length: 21 }, (_, index) => `tag${index}`),
      },
    ],
  });

  assert.equal(invalidType.success, false);
  assert.equal(tooManyTags.success, false);
});

test('business profile defaults missing offers to an empty list for existing revisions', () => {
  const { offers: _offers, ...legacyBusiness } = validBusiness;
  const parsed = createBusinessSchema.safeParse(legacyBusiness);

  assert.equal(parsed.success, true);
  if (parsed.success) assert.deepEqual(parsed.data.offers, []);
});

test('business search matches category synonyms and ignores accents', () => {
  assert.equal(
    matchesBusinessSearch('¿Dónde venden zapatos?', ['Calzados y accesorios']),
    true
  );
  assert.equal(
    matchesBusinessSearch('cafeterias', ['Cafeterías y pastelería']),
    true
  );
});

test('business search matches offer names and product tags', () => {
  assert.equal(
    matchesBusinessSearch('camisa hombre elegante', ['Camisa formal', 'hombre', 'ropa', 'elegante']),
    true
  );
  assert.equal(
    matchesBusinessSearch('zapatos deportivos', ['Zapatos deportivos', 'calzado', 'zapatillas', 'deporte']),
    true
  );
});

test('business search handles colloquial desires and common misspellings', () => {
  assert.equal(
    matchesBusinessSearch(
      'Tengo antojo de crema con fresas',
      ['Frutillas con crema', 'postre', 'dulce']
    ),
    true
  );
  assert.equal(
    matchesBusinessSearch(
      'nesecito una camiza formal para hombre',
      ['Camisa formal', 'hombre', 'ropa', 'elegante']
    ),
    true
  );
  assert.equal(
    matchesBusinessSearch(
      'donde hay zapatyas deportivas',
      ['Zapatos deportivos', 'calzado', 'zapatillas', 'deporte']
    ),
    true
  );
});

test('business search requires all useful terms and does not infer missing products', () => {
  assert.equal(
    matchesBusinessSearch('crema con fresas', ['Crema artesanal']),
    false
  );
  assert.equal(
    matchesBusinessSearch('crema con fresas', ['Postres: crema con fresas']),
    true
  );
});
