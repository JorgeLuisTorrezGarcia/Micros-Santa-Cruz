import type { BusinessSearchResult } from '../../domain/businesses.ts';
import type { POIItem } from '../../domain/places.ts';
import type { AgentChatMessage, AgentFunctionCall } from './chat.ts';
import React, { useRef, useEffect, useState } from 'react';
import { sendAgentMessage } from './agentService.ts';
import { Sparkles, RotateCcw } from 'lucide-react';
import { useCopilotChat } from './CopilotChatContext.tsx';
import { useDictation } from './useDictation.ts';
import { ChatComposer } from './ChatComposer.tsx';
import { ChatMessagesView } from './ChatMessagesView.tsx';

interface CopilotTabProps {
  pois: POIItem[];
  onExecutePlanRoute: (originName: string, destName: string) => void;
  onExecuteNearby: (locationName: string, radiusMeters?: number) => void;
  onExecuteHighlightLine: (lineIdOrNumber: string) => void;
  onExecuteGeofence: (targetName: string, thresholdMeters?: number) => void;
  onExecuteExplorePlaces: (category?: string, query?: string) => void;
  onExecuteBusinessSearch: (query: string) => void;
  businessSearchResults: BusinessSearchResult[] | null;
  onNavigateToTab: (tab: 'lines' | 'near' | 'route' | 'places') => void;
}

const QUICK_SUGGESTIONS = [
  '¿Qué micro me lleva de la Gabriel al Ventura Mall?',
  '¿Qué micros pasan cerca de La Ramada?',
  'Mostrame por dónde va la línea 72',
  'Avísame a 200m del Parque Urbano',
  'Hospitales cerca del 2do o 3er anillo',
  '¿Dónde encuentro tiendas de ropa?',
];

export const CopilotTab: React.FC<CopilotTabProps & { compact?: boolean }> = ({
  pois,
  onExecutePlanRoute,
  onExecuteNearby,
  onExecuteHighlightLine,
  onExecuteGeofence,
  onExecuteExplorePlaces,
  onExecuteBusinessSearch,
  businessSearchResults,
  onNavigateToTab,
  compact = false,
}) => {
  const {
    messages,
    setMessages,
    inputText,
    setInputText,
    isLoading,
    setIsLoading,
    geminiAvailable,
  } = useCopilotChat();
  const [onlineSession, setOnlineSession] = useState<symbol | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { isListening, speechStatus, speechError, stopListening, startListening, shouldListenRef } =
    useDictation(inputText, setInputText);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Dispatch function call to parent map actions
  const executeFunctionCall = (fc: AgentFunctionCall, messageId: string) => {
    const { name, args } = fc;

    if (name === 'planRoute') {
      onExecutePlanRoute(args.originName, args.destName);
      onNavigateToTab('route');
    } else if (name === 'searchNearbyMicros') {
      onExecuteNearby(args.locationName, args.radiusMeters);
      onNavigateToTab('near');
    } else if (name === 'highlightLine') {
      onExecuteHighlightLine(args.lineIdentifier);
      onNavigateToTab('lines');
    } else if (name === 'setGeofenceAlarm') {
      onExecuteGeofence(args.targetName, args.thresholdMeters);
    } else if (name === 'explorePlaces') {
      onExecuteExplorePlaces(args.category, args.query);
      onNavigateToTab('places');
    } else if (name === 'searchBusinesses') {
      onExecuteBusinessSearch(args.query);
    }

    // Mark action as executed in message
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, actionExecuted: true } : m))
    );
  };

  const handleSendMessage = async (textToSend?: string) => {
    if (shouldListenRef.current) stopListening();
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    setInputText('');

    const userMessageId = `user-${Date.now()}`;
    const userMessage: AgentChatMessage = {
      id: userMessageId,
      role: 'user',
      content: text,
      onlineSession,
      timestamp: Date.now(),
    };

    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    setIsLoading(true);

    try {
      const response = await sendAgentMessage(text, messages, pois, onlineSession);

      const botMessageId = `bot-${Date.now()}`;
      const botMessage: AgentChatMessage = {
        id: botMessageId,
        role: 'model',
        content: response.reply,
        onlineSession,
        timestamp: Date.now(),
        functionCalls: response.functionCalls,
        actionExecuted: false,
      };

      setMessages((prev) => [...prev, botMessage]);

      // If Function Calls are returned, execute automatically for instant responsiveness!
      if (response.functionCalls && response.functionCalls.length > 0) {
        response.functionCalls.forEach((fc) => {
          executeFunctionCall(fc, botMessageId);
        });
      }

    } catch (err: unknown) {
      console.error('Agent chat error:', err);
      const errorMessage: AgentChatMessage = {
        id: `err-${Date.now()}`,
        role: 'model',
        content:
          'No pude responder ahora. Revisa tu conexión e inténtalo nuevamente; mientras tanto, puedes consultar las rutas desde el mapa.',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (shouldListenRef.current) stopListening();
    setInputText('');
    setMessages([
      {
        id: 'welcome-reset',
        role: 'model',
        content: 'Historial reiniciado. ¿En qué ruta o línea de micro de Santa Cruz te puedo colaborar?',
        timestamp: Date.now(),
      },
    ]);
  };

  return (
    <div className="flex flex-col h-full space-y-2">
      {!compact && (
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-bold text-slate-200">SIMU scz</span>
              <span className="text-[10px] text-slate-400 block leading-none">
                Copiloto Inteligente de Rutas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleClearHistory}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition"
              title="Reiniciar chat"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <ChatMessagesView
        messages={messages}
        isLoading={isLoading}
        messagesEndRef={messagesEndRef}
        executeFunctionCall={executeFunctionCall}
      />

      {businessSearchResults !== null && (
        <section className="max-h-44 flex-none space-y-1 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/80 p-2">
          <h3 className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Negocios encontrados · información publicada por el negocio
          </h3>
          {businessSearchResults.length === 0 ? (
            <p className="py-2 text-[11px] text-slate-400">
              No encontramos coincidencias en las fichas publicadas.
            </p>
          ) : businessSearchResults.map((business) => (
            <article key={business.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
              <h4 className="text-[11px] font-semibold text-slate-100">{business.name}</h4>
              <p className="text-[10px] text-emerald-300">{business.category}</p>
              {business.description && (
                <p className="mt-1 text-[10px] text-slate-300">{business.description}</p>
              )}
              {business.locations.map((location) => (
                <p key={location.id} className="mt-1 text-[10px] text-slate-400">
                  {location.name ? `${location.name} · ` : ''}
                  {location.addressDir || `${location.lat.toFixed(4)}, ${location.lon.toFixed(4)}`}
                </p>
              ))}
              {business.offers.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {business.offers.map((offer) => (
                    <li key={offer.id} className="text-[10px] text-slate-300">
                      <span className="font-medium text-slate-100">{offer.name}</span>
                      <span className="text-slate-500">
                        {' · '}
                        {offer.type === 'product' ? 'Producto' : 'Servicio'}
                      </span>
                      {offer.tags.length > 0 && (
                        <span className="text-slate-400"> · {offer.tags.join(', ')}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
                {business.websiteUrl && (
                  <a href={business.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline">
                    Sitio web
                  </a>
                )}
                {business.phone && <span className="text-slate-300">{business.phone}</span>}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Quick Suggestion Pills */}
      {messages.length <= 2 && (
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-1 text-[11px] touch-pan-x">
          {QUICK_SUGGESTIONS.map((sug, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(sug)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white whitespace-nowrap shrink-0 transition"
            >
              {sug}
            </button>
          ))}
        </div>
      )}

      <div className="text-[11px] leading-snug text-slate-400">
        {geminiAvailable && (
          <label className="mb-1 flex cursor-pointer items-start gap-2 text-slate-200">
            <input type="checkbox" className="size-4 shrink-0 accent-emerald-500" disabled={isLoading}
              checked={onlineSession !== null}
              onChange={event => setOnlineSession(event.target.checked ? Symbol() : null)} />
            Tengo 18 años o más y acepto enviar a Gemini cada consulta y hasta seis mensajes
            previos de esta sesión con IA.
          </label>
        )}
        {onlineSession === null ? 'Modo local.' : 'Gemini activo.'} Evita datos personales y verifica el destino.{' '}
        <a href="/politica-de-privacidad.html#copiloto" target="_blank" rel="noopener noreferrer"
          className="text-emerald-300 underline">Voz y privacidad</a>
      </div>
      <ChatComposer
        inputText={inputText}
        setInputText={setInputText}
        isLoading={isLoading}
        isListening={isListening}
        speechStatus={speechStatus}
        speechError={speechError}
        onToggleListening={() => {
          if (shouldListenRef.current) stopListening();
          else startListening();
        }}
        handleSendMessage={handleSendMessage}
      />
    </div>
  );
};
