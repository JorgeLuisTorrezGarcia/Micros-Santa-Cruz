import type { POIItem } from '../../domain/places.ts';
import type { AgentFunctionCall } from './chat.ts';

type AgentFallbackResponse = {
  reply: string;
  functionCalls: AgentFunctionCall[];
};

type PlaceMention = {
  name: string;
  start: number;
  end: number;
};

const PLACE_NAME_STOP_WORDS = new Set([
  'antiguo',
  'avenida',
  'av',
  'campus',
  'central',
  'centro',
  'ciencias',
  'comercial',
  'cruz',
  'de',
  'del',
  'el',
  'en',
  'facultad',
  'hospital',
  'instituto',
  'la',
  'las',
  'los',
  'mercado',
  'modulo',
  'modulos',
  'nuevo',
  'parque',
  'plaza',
  'principal',
  'santa',
  'universidad',
  'y',
]);

const PLACE_CATEGORY_PATTERNS: Array<[RegExp, string]> = [
  [/\b(universidad|universidades|universitario|universitaria)\b/, 'Universidades'],
  [/\b(mall|shopping|centro comercial|centros comerciales)\b/, 'Centros Comerciales'],
  [
    /\b(hospital|hospitales|clinica|clinicas|salud|medico|medica)\b/,
    'Hospitales y Centros de Salud',
  ],
  [/\b(mercado|mercados|feria|ferias)\b/, 'Mercados'],
  [/\b(plaza|plazas|parque|parques)\b/, 'Plazas y Parques'],
  [
    /\b(terminal|terminales|transporte|aeropuerto|aeropuertos)\b/,
    'Terminales y Transporte',
  ],
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function getPlaceAliases(name: string): string[] {
  const normalizedName = normalizeText(name);
  if (!normalizedName) return [];

  const tokens = normalizedName.split(' ');
  const aliases = new Set([normalizedName]);

  const leadingInitials: string[] = [];
  for (const token of tokens) {
    if (token.length !== 1) break;
    leadingInitials.push(token);
  }
  if (leadingInitials.length > 1) {
    aliases.add(leadingInitials.join(''));
    aliases.add(leadingInitials.join(' '));
  }

  for (const token of tokens) {
    if (token.length >= 4 && !PLACE_NAME_STOP_WORDS.has(token)) {
      aliases.add(token);
    }
  }

  return [...aliases].sort((a, b) => b.length - a.length);
}

function findPlaceMentions(message: string, places: POIItem[]): PlaceMention[] {
  const normalizedMessage = normalizeText(message);
  if (!normalizedMessage) return [];

  const paddedMessage = ` ${normalizedMessage} `;
  const candidates: PlaceMention[] = [];

  for (const place of places) {
    const name = typeof place.name === 'string' ? place.name.trim() : '';
    if (!name) continue;

    let bestMatch: PlaceMention | undefined;
    for (const alias of getPlaceAliases(name)) {
      const index = paddedMessage.indexOf(` ${alias} `);
      if (index < 0) continue;

      const match = {
        name,
        start: index,
        end: index + alias.length,
      };
      if (!bestMatch || match.end - match.start > bestMatch.end - bestMatch.start) {
        bestMatch = match;
      }
    }

    if (bestMatch) candidates.push(bestMatch);
  }

  candidates.sort(
    (a, b) => a.start - b.start || b.end - b.start - (a.end - a.start)
  );

  const mentions: PlaceMention[] = [];
  for (const candidate of candidates) {
    if (mentions.some((mention) => candidate.start < mention.end && mention.start < candidate.end)) {
      continue;
    }
    mentions.push(candidate);
  }

  return mentions.sort((a, b) => a.start - b.start);
}

function getPlaceCategory(message: string): string | undefined {
  return PLACE_CATEGORY_PATTERNS.find(([pattern]) => pattern.test(message))?.[1];
}

function createResponse(
  reply: string,
  functionCall?: AgentFunctionCall
): AgentFallbackResponse {
  return {
    reply,
    functionCalls: functionCall ? [functionCall] : [],
  };
}

export function parseAgentMessageLocally(
  message: string,
  places: POIItem[]
): AgentFallbackResponse {
  const normalizedMessage = normalizeText(message);
  const mentions = findPlaceMentions(message, places);
  const matchedNames = mentions.map(({ name }) => name);

  const alarmIntent = /\b(alarma|avisame|avisa|avisar|bajada|alerta)\b/.test(
    normalizedMessage
  );
  if (alarmIntent) {
    const targetName = matchedNames[matchedNames.length - 1];
    if (!targetName) {
      return createResponse(
        'Puedo activar el aviso de bajada; dime el nombre del lugar donde quieres que te avise.'
      );
    }

    const meterMatch = normalizedMessage.match(/\b(\d{2,3})\s*(?:m|metros)\b/);
    const blockMatch = normalizedMessage.match(/\b(\d+)\s*cuadras?\b/);
    const thresholdMeters = meterMatch
      ? Number(meterMatch[1])
      : blockMatch
        ? Number(blockMatch[1]) * 100
        : 200;

    return createResponse(
      `Listo, puedes activar el aviso al acercarte a ${targetName} (${thresholdMeters} m).`,
      {
        name: 'setGeofenceAlarm',
        args: { targetName, thresholdMeters },
      }
    );
  }

  const hasRouteConnector =
    /\b(desde|de)\b.*\b(a|al|hasta|hacia)\b/.test(normalizedMessage);
  const routeIntent =
    /\b(como llego|como voy|como llegar|ruta|viajar|viaje|llevame|me lleva|lleva)\b/.test(
      normalizedMessage
    ) || hasRouteConnector;
  if (routeIntent && matchedNames.length >= 2) {
    const [originName, destName] = matchedNames;
    return createResponse(
      `Te preparé la ruta desde ${originName} hasta ${destName}. Revisa las opciones en el mapa.`,
      {
        name: 'planRoute',
        args: { originName, destName },
      }
    );
  }

  const businessSearchIntent =
    /\b(negocio|negocios|tienda|tiendas|comprar|compra|busco|buscar|buscame|nesecito|necesito|quisiera|quiero|deseo|antojo|donde|vende|venden|ropa|vestir|camisa|camisas|zapato|zapatos|zapatilla|zapatillas|calzado|calzados|restaurante|restaurantes|cafeteria|cafeterias|comer|crema|fresa|frutillas|celular|cabello|peluqueria|barberia|servicio|catalogo)\b/.test(
      normalizedMessage
    );
  if (businessSearchIntent) {
    return createResponse(
      'Buscaré negocios usando la información que sus dueños publicaron.',
      {
        name: 'searchBusinesses',
        args: { query: message },
      }
    );
  }

  const category = getPlaceCategory(normalizedMessage);
  const explicitPlaceSearch =
    /\b(lugares|sitios|atracciones|mostrame|mostrar|explorar|explora|busca|buscar|lista)\b/.test(
      normalizedMessage
    );
  if (category && explicitPlaceSearch) {
    const query = matchedNames[0];
    return createResponse(
      `Te muestro lugares de ${category}${query ? ` relacionados con ${query}` : ''}.`,
      {
        name: 'explorePlaces',
        args: { category, ...(query ? { query } : {}) },
      }
    );
  }

  const nearbyIntent =
    /\b(cerca|cercano|cercana|alrededor|pasan|pasar|pasa)\b/.test(normalizedMessage) ||
    /\bmicros?\b.*\b(por|en)\b/.test(normalizedMessage);
  const asksForMicros = /\b(micro|micros|linea|lineas)\b/.test(normalizedMessage);
  if (nearbyIntent && (asksForMicros || !category)) {
    const locationName = matchedNames[matchedNames.length - 1];
    if (!locationName) {
      return createResponse(
        'Dime el nombre de un lugar de Santa Cruz y buscaré qué micros pasan cerca.'
      );
    }

    const radiusMatch = normalizedMessage.match(/\b(\d{2,4})\s*(?:m|metros)\b/);
    return createResponse(
      `Te muestro los micros que pasan cerca de ${locationName}.`,
      {
        name: 'searchNearbyMicros',
        args: {
          locationName,
          ...(radiusMatch ? { radiusMeters: Number(radiusMatch[1]) } : {}),
        },
      }
    );
  }

  const lineMatch = message.match(/\b(\d{1,3}[a-z]?)\b/i);
  const asksForLine =
    /\b(linea|recorrido|mostrame|mostrar|mostra|donde va|por donde va)\b/.test(
      normalizedMessage
    );
  if (asksForLine && lineMatch) {
    const lineIdentifier = lineMatch[1];
    return createResponse(
      `Te resalto el recorrido de la Línea ${lineIdentifier} en el mapa.`,
      {
        name: 'highlightLine',
        args: { lineIdentifier },
      }
    );
  }

  if (category) {
    const query = matchedNames[0];
    return createResponse(
      `Te muestro lugares de ${category}${query ? ` relacionados con ${query}` : ''}.`,
      {
        name: 'explorePlaces',
        args: { category, ...(query ? { query } : {}) },
      }
    );
  }

  if (routeIntent) {
    return createResponse(
      'Para calcular la ruta necesito el origen y el destino. Por ejemplo: “¿Qué micro me lleva de la Gabriel al Ventura Mall?”'
    );
  }

  return createResponse(
    'Soy SIMU, tu copiloto de micros de Santa Cruz. Puedes pedirme una ruta entre dos lugares, consultar una línea o buscar micros cerca de un sitio.'
  );
}
