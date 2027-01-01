const STOP_WORDS = new Set([
  'busco','buscar','buscame','cerca','compra','comprar','comer','con','de','del',
  'donde','el','en','gustaria','hay','la','las','local','locales','los','me',
  'necesito','nesecito','nesesito','negocio','negocios','para','por','podria',
  'podrias','puedo','que','quiero','kiero','quisiera','se','sitio','sitios',
  'tienda','tiendas','un','una','vende','venden','vender','tengo','antojo',
  'deseo','algun','alguna','algunos','algunas','porfa','porfavor','favor',
  'ocupo','usted','como','cual','dime','decirme','mostrar','muestrame',
]);

const SEARCH_SYNONYMS: Record<string, string[]> = {
  zapato: ['zapato','zapatos','calzado','calzados','zapatilla','zapatillas'],
  zapatos: ['zapato','zapatos','calzado','calzados','zapatilla','zapatillas'],
  calzado: ['zapato','zapatos','calzado','calzados','zapatilla','zapatillas'],
  calzados: ['zapato','zapatos','calzado','calzados','zapatilla','zapatillas'],
  zapatilla: ['zapatilla','zapatillas','zapato','zapatos','calzado','deportivo'],
  zapatillas: ['zapatilla','zapatillas','zapato','zapatos','calzado','deportivo'],
  cafe: ['cafe','cafeteria','cafeterias'],
  cafes: ['cafe','cafeteria','cafeterias'],
  cafeteria: ['cafe','cafeteria','cafeterias','cafeteria'],
  cafeterias: ['cafe','cafeteria','cafeterias'],
  ropa: ['ropa','vestimenta','moda','vestir'],
  vestir: ['ropa','vestimenta','moda','vestir','vestuario'],
  vestidos: ['vestido','vestidos','ropa','vestimenta','moda'],
  camisa: ['camisa','camisas','ropa','hombre','varon'],
  camisas: ['camisa','camisas','ropa','hombre','varon'],
  fresas: ['fresa','fresas','frutilla','frutillas'],
  frutillas: ['fresa','fresas','frutilla','frutillas'],
  fresa: ['fresa','fresas','frutilla','frutillas'],
  frutilla: ['fresa','fresas','frutilla','frutillas'],
  crema: ['crema','cremoso','postre','dulce'],
  celular: ['celular','celulares','telefono','telefonos','movil','reparacion'],
  celulares: ['celular','celulares','telefono','telefonos','movil','reparacion'],
  corte: ['corte','cabello','peluqueria','peluquero','barberia'],
  cabello: ['corte','cabello','peluqueria','peluquero','barberia'],
  deportivo: ['deportivo','deportiva','deportes','deporte'],
  deportiva: ['deportivo','deportiva','deportes','deporte'],
  deportivas: ['deportivo','deportiva','deportes','deporte'],
};

export function normalizeBusinessSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'n')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLemma(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('itos') && token.length > 6) return token.slice(0, -4);
  if (token.endsWith('itas') && token.length > 6) return token.slice(0, -4);
  if (token.endsWith('ces') && token.length > 5) return `${token.slice(0, -3)}z`;
  if (token.endsWith('es') && token.length > 5) return token.slice(0, -2);
  if (token.endsWith('s') && token.length > 4) return token.slice(0, -1);
  return token;
}

export function getBusinessSearchTerms(query: string): string[] {
  const seen = new Set<string>();
  return normalizeBusinessSearchText(query)
    .split(' ')
    .map(getLemma)
    .filter((term) => {
      if (term.length <= 1 || STOP_WORDS.has(term) || seen.has(term)) return false;
      seen.add(term);
      return true;
    });
}

export function getBusinessSearchVariants(term: string): string[] {
  const lemma = getLemma(term);
  const variants = SEARCH_SYNONYMS[lemma] || SEARCH_SYNONYMS[term] || [lemma];
  const result = new Set<string>();
  for (const variant of variants) {
    result.add(normalizeBusinessSearchText(variant));
  }
  if (lemma.startsWith('zapat')) {
    for (const variant of ['zapato', 'zapatos', 'zapatilla', 'zapatillas', 'calzado', 'deportivo']) {
      result.add(variant);
    }
  }
  result.add(lemma);
  return [...result];
}

function levenshteinDistance(left: string, right: string): number {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1)
      );
    }
    previous = current;
  }
  return previous[right.length];
}

function similarity(left: string, right: string): number {
  const longest = Math.max(left.length, right.length);
  if (longest === 0) return 1;
  return 1 - levenshteinDistance(left, right) / longest;
}

export function scoreBusinessSearch(
  query: string,
  fields: Array<string | null | undefined>
): number {
  const terms = getBusinessSearchTerms(query);
  if (terms.length === 0) return 0;

  const text = normalizeBusinessSearchText(fields.filter(Boolean).join(' '));
  const words = text.split(' ').filter(Boolean);
  let matchedWeight = 0;
  let exactOrSynonymMatches = 0;

  for (const term of terms) {
    let best = 0;
    for (const variant of getBusinessSearchVariants(term)) {
      if (text.includes(variant)) {
        best = Math.max(best, variant.length === term.length ? 1 : 0.95);
        continue;
      }
      for (const word of words) {
        if (word.length < 4 || variant.length < 4) continue;
        const score = similarity(variant, word);
        best = Math.max(best, score);
      }
    }
    if (best >= 0.75) {
      matchedWeight += best;
      if (best >= 0.95) exactOrSynonymMatches += 1;
    }
  }

  if (exactOrSynonymMatches === 0 && terms.length > 1) return 0;
  if (terms.length === 1) return matchedWeight >= 0.82 ? Math.round(matchedWeight * 100) : 0;

  const coverage = matchedWeight / terms.length;
  if (terms.length === 2) return coverage >= 0.82 ? Math.round(coverage * 100) : 0;
  return coverage >= 0.67 ? Math.round(coverage * 100) : 0;
}

export function matchesBusinessSearch(
  query: string,
  fields: Array<string | null | undefined>
): boolean {
  return scoreBusinessSearch(query, fields) > 0;
}
