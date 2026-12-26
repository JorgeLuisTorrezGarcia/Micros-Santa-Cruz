const STOP_WORDS = new Set([
  'busco',
  'buscar',
  'buscame',
  'cerca',
  'compra',
  'comprar',
  'comer',
  'con',
  'de',
  'del',
  'donde',
  'el',
  'en',
  'gustaria',
  'hay',
  'la',
  'las',
  'local',
  'locales',
  'los',
  'me',
  'necesito',
  'negocio',
  'negocios',
  'para',
  'por',
  'puedo',
  'que',
  'quiero',
  'quisiera',
  'se',
  'sitio',
  'sitios',
  'tienda',
  'tiendas',
  'un',
  'una',
  'vende',
  'venden',
]);

const SEARCH_SYNONYMS: Record<string, string[]> = {
  zapato: ['zapato', 'zapatos', 'calzado', 'calzados'],
  zapatos: ['zapato', 'zapatos', 'calzado', 'calzados'],
  calzado: ['zapato', 'zapatos', 'calzado', 'calzados'],
  calzados: ['zapato', 'zapatos', 'calzado', 'calzados'],
  cafe: ['cafe', 'café', 'cafeteria', 'cafetería', 'cafeterias', 'cafeterías'],
  cafes: ['cafe', 'café', 'cafeteria', 'cafetería', 'cafeterias', 'cafeterías'],
  cafeteria: ['cafeteria', 'cafetería', 'cafeterias', 'cafeterías', 'cafe', 'café'],
  cafeterias: ['cafeteria', 'cafetería', 'cafeterias', 'cafeterías', 'cafe', 'café'],
  ropa: ['ropa', 'vestimenta', 'moda'],
};

export function normalizeBusinessSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getBusinessSearchTerms(query: string): string[] {
  return normalizeBusinessSearchText(query)
    .split(' ')
    .filter((term) => term.length > 1 && !STOP_WORDS.has(term));
}

export function getBusinessSearchVariants(term: string): string[] {
  return SEARCH_SYNONYMS[term] || [term];
}

export function matchesBusinessSearch(
  query: string,
  fields: Array<string | null | undefined>
): boolean {
  const terms = getBusinessSearchTerms(query);
  if (terms.length === 0) return false;

  const text = normalizeBusinessSearchText(fields.filter(Boolean).join(' '));
  return terms.every((term) =>
    getBusinessSearchVariants(term).some((variant) =>
      text.includes(normalizeBusinessSearchText(variant))
    )
  );
}
