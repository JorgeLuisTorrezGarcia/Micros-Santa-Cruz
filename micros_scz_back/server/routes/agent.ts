import { chatSchema } from '../db/validation.ts';
import { Router } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import type { FunctionDeclaration } from '@google/genai';

export const agentRouter = Router();

let cachedAi: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

export function geminiEnabled(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return process.env.GEMINI_ENABLED === 'true' && Boolean(apiKey) &&
    apiKey !== 'MY_GEMINI_API_KEY' && apiKey !== 'TU_API_KEY_DE_GEMINI';
}

function getAiClient(): GoogleGenAI | null {
  if (!geminiEnabled()) return null;
  const apiKey = process.env.GEMINI_API_KEY!.trim();

  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

const tools: { functionDeclarations: FunctionDeclaration[] }[] = [
  {
    functionDeclarations: [
      {
        name: 'planRoute',
        description:
          'Calcula rutas de micro (directas o con transbordo) entre un punto de origen A y un destino B en Santa Cruz de la Sierra.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            originName: {
              type: Type.STRING,
              description:
                'Nombre o referencia del lugar de origen (ej. UAGRM, El Cristo, Ventura Mall, Terminal Bimodal, Mi ubicación actual)',
            },
            destName: {
              type: Type.STRING,
              description:
                'Nombre o referencia del lugar de destino (ej. Mercado La Ramada, Los Pozos, Hospital Japonés, Cine Center, Parque Urbano)',
            },
          },
          required: ['originName', 'destName'],
        },
      },
      {
        name: 'searchNearbyMicros',
        description:
          'Busca las líneas de micro que pasan cerca de un punto o lugar de referencia en Santa Cruz.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            locationName: {
              type: Type.STRING,
              description:
                'Nombre del lugar de referencia (ej. Parque Urbano, UAGRM, Ventura Mall, 2do Anillo, Clínica Foianini)',
            },
            radiusMeters: {
              type: Type.NUMBER,
              description: 'Radio de búsqueda en metros (ej. 300 o 500 metros)',
            },
          },
          required: ['locationName'],
        },
      },
      {
        name: 'highlightLine',
        description:
          'Muestra y resalta el recorrido completo de una línea de micro específica en el mapa (ej. Línea 72, Línea 11, Línea 101, Línea 17, etc.).',
        parameters: {
          type: Type.OBJECT,
          properties: {
            lineIdentifier: {
              type: Type.STRING,
              description:
                'Número o nombre identificador de la línea de micro (ej. "72", "11", "101", "17", "18", "73", "8")',
            },
          },
          required: ['lineIdentifier'],
        },
      },
      {
        name: 'setGeofenceAlarm',
        description:
          'Activa la alarma y vibración de bajada por proximidad GPS cuando el pasajero se acerque a su destino o parada.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            targetName: {
              type: Type.STRING,
              description:
                'Nombre del lugar o parada de destino donde bajará el pasajero (ej. Ventura Mall, La Ramada, UAGRM)',
            },
            thresholdMeters: {
              type: Type.NUMBER,
              description:
                'Distancia de aviso en metros antes de llegar: 100, 200 o 300 metros.',
            },
          },
          required: ['targetName'],
        },
      },
      {
        name: 'searchBusinesses',
        description:
          'Busca negocios aprobados en Santa Cruz por nombre, categoría, descripción registrada, nombre de producto o servicio y etiquetas registradas. No infieras disponibilidad, inventario, precios, horarios ni datos que no aparezcan en la ficha.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            query: {
              type: Type.STRING,
              description:
                'Consulta del usuario para buscar coincidencias en los datos publicados: nombre, categoría, descripción, productos, servicios o etiquetas.',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'explorePlaces',
        description:
          'Filtra y muestra lugares de interés en Santa Cruz por categoría o término de búsqueda.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              description:
                'Categoría a explorar: "Universidades", "Centros Comerciales", "Mercados", "Hospitales y Centros de Salud", "Plazas y Parques", "Terminales y Transporte" o "Todos"',
            },
            query: {
              type: Type.STRING,
              description:
                'Término de búsqueda opcional dentro de los lugares (ej. UAGRM, Foianini, Ventura)',
            },
          },
        },
      },
    ],
  },
];

const SYSTEM_INSTRUCTION = `Eres "SIMU", el copiloto inteligente oficial de transporte público para los micros de Santa Cruz de la Sierra, Bolivia.
Tu misión es guiar de forma cálida, práctica y eficiente a los pasajeros locales y visitantes.
Conoces en profundidad la geografía de Santa Cruz: los Anillos (1er al 8vo anillo), las Radiales y avenidas troncales (Monseñor Rivero, Cristo Redentor / Banzer, San Martín en Equipetrol, Santos Dumont, Doble Vía a La Guardia, San Aurelio, 3 Pasos al Frente, Virgen de Cotoca, Av. Brasil), y los hitos clave, Plaza 24 de Septiembre, Campus UAGRM, Ventura Mall, Las Brisas, Mercado La Ramada, Los Pozos, Mutualista, Parque Urbano, Terminal Bimodal, Aeropuertos Viru Viru y El Trompillo).

IMPORTANTE - REGLAS DE EJECUCIÓN AGÉNTICA:
1. Cuando el usuario pregunte cómo viajar o qué micro tomar entre dos puntos, o cómo ir de un lugar A a B, invoca 'planRoute' con originName y destName.
2. Si el usuario pregunta qué micros pasan cerca de un lugar, o qué micros tomar desde un lugar determinado, invoca 'searchNearbyMicros'.
3. Si el usuario pide ver el recorrido de una línea de micro ("mostrame la 72", "por dónde va la 11"), invoca 'highlightLine'.
4. Si el usuario pide que le avises o le pongas alarma cuando esté llegando ("avísame a 2 cuadras del Ventura"), invoca 'setGeofenceAlarm'.
5. Si el usuario busca universidades, hospitales, mercados o atracciones, invoca 'explorePlaces'.
6. Si busca un negocio por nombre, categoría o descripción, invoca 'searchBusinesses'. Usa solo datos publicados y aprobados; no afirmes disponibilidad de productos, horarios ni otros datos no registrados.

Pautas de comunicación:
- Responde siempre en español cruceño natural, educado y conciso.
- Destaca detalles útiles para el pasajero (ej. si es directo, si tiene 1 transbordo, tiempo estimado y referencia de bajada).
- Mantén las respuestas claras y legibles para celular.`;

agentRouter.post('/chat', async (req, res) => {
  const disconnected = new AbortController();
  const cancel = () => disconnected.abort();
  res.once('close', cancel);
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Revisa el mensaje y el historial.' });
    const { message, history } = parsed.data;

    const ai = getAiClient();
    if (!ai) {
      return res.json({
        reply: '',
        functionCalls: [],
        fallback: true,
      });
    }

    const contents = history.map(item => ({ role: item.role, parts: [{ text: item.content }] }));

    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools,
          abortSignal: AbortSignal.any([disconnected.signal, AbortSignal.timeout(7000)]),
          maxOutputTokens: 1024,
          httpOptions: { retryOptions: { attempts: 1 } },
        },
      });
    } catch {
      if (disconnected.signal.aborted) return;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-flash-latest',
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            tools,
            abortSignal: AbortSignal.any([disconnected.signal, AbortSignal.timeout(6000)]),
            maxOutputTokens: 1024,
            httpOptions: { retryOptions: { attempts: 1 } },
          },
        });
      } catch {
        if (disconnected.signal.aborted) return;
        return res.json({
          reply: '',
          functionCalls: [],
          fallback: true,
        });
      }
    }

    const replyText = response.text || '';
    const functionCalls = (response.functionCalls || []).map((fc: any) => ({
      name: fc.name,
      args: fc.args || {},
    }));

    return res.json({
      reply: replyText,
      functionCalls,
    });
  } catch {
    return res.json({
      reply: '',
      functionCalls: [],
      fallback: true,
    });
  } finally {
    res.off('close', cancel);
  }
});
