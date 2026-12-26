import test from 'node:test';
import assert from 'node:assert/strict';
import { createBusinessSchema } from './db/validation.ts';
import { matchesBusinessSearch } from './utils/business-search.ts';

const validBusiness = {
  name: 'Tienda Central',
  category: 'Ropa y moda',
  description: 'Ropa y accesorios.',
  websiteUrl: 'https://example.com',
  catalogUrl: null,
  phone: null,
  whatsappUrl: null,
  locations: [
    {
      name: 'Sucursal Centro',
      lat: -17.7833,
      lon: -63.1821,
      addressDir: 'Centro de Santa Cruz',
    },
  ],
};

test('business profile accepts approved categories and HTTPS links', () => {
  const parsed = createBusinessSchema.safeParse(validBusiness);

  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.locations.length, 1);
    assert.equal(parsed.data.websiteUrl, 'https://example.com');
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
