import React, { useState, useRef, useEffect } from 'react';
import {
  AgentChatMessage,
  AgentFunctionCall,
  Coordinates,
  POIItem,
  RouteItem,
} from '../types.ts';
import type { BusinessSearchResult } from '../types.ts';
import { sendAgentMessage } from '../services/agentService.ts';
import {
  Sparkles,
  Send,
  RotateCcw,
  Navigation,
  Compass,
  Bus,
  BellRing,
  Building,
  Check,
  ArrowRight,
  Bot,
  User,
  Mic,
  MicOff,
} from 'lucide-react';
import { useCopilotChat } from './CopilotChatContext.tsx';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike extends ArrayLike<SpeechRecognitionAlternativeLike> {
  isFinal: boolean;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionLike;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  }
}

interface CopilotTabProps {
  pois: POIItem[];
  routes: RouteItem[];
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

interface ChatMessagesViewProps {
  messages: AgentChatMessage[];
  isLoading: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  executeFunctionCall: (fc: AgentFunctionCall, messageId: string) => void;
}

function ChatMessagesView({
  messages,
  isLoading,
  messagesEndRef,
  executeFunctionCall,
}: ChatMessagesViewProps) {
  return (
    <>
      {/* Chat Messages Viewport */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 -mr-1 text-xs">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar Icon */}
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  isUser
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-indigo-600 text-white shadow-sm'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-[85%] rounded-2xl p-3 border space-y-2 ${
                  isUser
                    ? 'bg-emerald-950/70 border-emerald-700/60 text-emerald-100 rounded-tr-none'
                    : 'bg-slate-800/80 border-slate-700/80 text-slate-200 rounded-tl-none shadow-md'
                }`}
              >
                <div className="prose prose-invert prose-xs text-xs leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </div>

                {/* Render Interactive Action Cards if Function Calls were made */}
                {msg.functionCalls && msg.functionCalls.length > 0 && (
                  <div className="space-y-1.5 pt-1.5 border-t border-slate-700/60">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                      Acción sobre el mapa:
                    </span>

                    {msg.functionCalls.map((fc, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-xl bg-slate-900/90 border border-indigo-500/40 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {fc.name === 'planRoute' && <Navigation className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          {fc.name === 'searchNearbyMicros' && <Compass className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
                          {fc.name === 'highlightLine' && <Bus className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          {fc.name === 'setGeofenceAlarm' && <BellRing className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                          {fc.name === 'explorePlaces' && <Building className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                          {fc.name === 'searchBusinesses' && <Building className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}

                          <div className="min-w-0 text-[11px]">
                            {fc.name === 'planRoute' && (
                              <p className="truncate font-semibold text-slate-200">
                                Ruta: {fc.args.originName} → {fc.args.destName}
                              </p>
                            )}
                            {fc.name === 'searchNearbyMicros' && (
                              <p className="truncate font-semibold text-slate-200">
                                Micros cerca de: {fc.args.locationName}
                              </p>
                            )}
                            {fc.name === 'highlightLine' && (
                              <p className="truncate font-semibold text-slate-200">
                                Recorrido Línea {fc.args.lineIdentifier}
                              </p>
                            )}
                            {fc.name === 'setGeofenceAlarm' && (
                              <p className="truncate font-semibold text-slate-200">
                                Alarma: {fc.args.targetName} ({fc.args.thresholdMeters || 200} m)
                              </p>
                            )}
                            {fc.name === 'explorePlaces' && (
                              <p className="truncate font-semibold text-slate-200">
                                Explorar: {fc.args.category || fc.args.query || 'Lugares'}
                              </p>
                            )}
                            {fc.name === 'searchBusinesses' && (
                              <p className="truncate font-semibold text-slate-200">
                                Buscar negocios: {fc.args.query || 'por categoría'}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => executeFunctionCall(fc, msg.id)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] shrink-0 transition flex items-center gap-1 shadow-sm active:scale-95"
                        >
                          <span>{msg.actionExecuted ? 'Ver' : 'Ejecutar'}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Message timestamp */}
                {!isUser && (
                  <div className="flex items-center pt-1 text-[10px] text-slate-400">
                    <span>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-indigo-300 p-2 rounded-xl bg-slate-900/60 border border-slate-800 animate-pulse">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
            <span>Consultando rutas y geografía de Santa Cruz...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
    </>
  );
}

interface ChatComposerProps {
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  isLoading: boolean;
  isListening: boolean;
  speechStatus: string | null;
  speechError: string | null;
  onToggleListening: () => void;
  handleSendMessage: (text?: string) => Promise<void>;
}

function ChatComposer({
  inputText,
  setInputText,
  isLoading,
  isListening,
  speechStatus,
  speechError,
  onToggleListening,
  handleSendMessage,
}: ChatComposerProps) {
  return (
    <>
      {/* Text chat input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-slate-700 focus-within:border-indigo-500 transition"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Escribe qué micro tomar, cómo ir, o activa una alarma..."
          readOnly={isListening}
          className="flex-1 bg-transparent border-0 px-2 py-1 text-xs text-slate-100 placeholder-slate-400 focus:outline-none min-w-0"
        />

        <button
          type="button"
          onClick={onToggleListening}
          disabled={isLoading}
          aria-pressed={isListening}
          aria-label={isListening ? 'Detener dictado por voz' : 'Dictar consulta por voz'}
          title={isListening ? 'Detener dictado' : 'Dictar consulta por voz'}
          className={`p-2 rounded-lg transition shrink-0 ${
            isListening
              ? 'bg-rose-600 text-white shadow-md shadow-rose-950/40'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {isListening ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>

        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className={`p-2 rounded-lg font-bold text-xs transition shrink-0 ${
            inputText.trim() && !isLoading
              ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md active:scale-95'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
          title="Enviar mensaje al copiloto"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
      {(speechStatus || speechError) && (
        <p
          role={speechError ? 'alert' : 'status'}
          className={`px-1 text-[11px] ${
            speechError ? 'text-rose-300' : 'text-emerald-300'
          }`}
        >
          {speechError || speechStatus}
        </p>
      )}
    </>
  );
}

export const CopilotTab: React.FC<CopilotTabProps & { compact?: boolean }> = ({
  pois,
  routes,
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
  } = useCopilotChat();
  const [isListening, setIsListening] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldListenRef = useRef(false);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const baseTextRef = useRef('');

  const stopListening = () => {
    shouldListenRef.current = false;
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
    setSpeechStatus(null);
  };

  const startListening = () => {
    const Recognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : undefined;

    if (!Recognition) {
      setSpeechError('Este navegador no admite dictado por voz. Puedes escribir tu consulta.');
      setSpeechStatus(null);
      return;
    }
    if (!window.isSecureContext) {
      setSpeechError('Para usar el micrófono, abre SIMU mediante una conexión segura.');
      setSpeechStatus(null);
      return;
    }

    setSpeechError(null);
    setSpeechStatus('Solicitando permiso para usar el micrófono…');
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    baseTextRef.current = inputText.trim();
    shouldListenRef.current = true;
    setIsListening(true);

    const startRecognition = () => {
      if (!shouldListenRef.current) return;
      const recognition = new Recognition();
      recognitionRef.current = recognition;
      recognition.lang = 'es-BO';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        setSpeechStatus('Escuchando… Puedes hablar con naturalidad.');
      };
      recognition.onresult = (event) => {
        let interimTranscript = '';
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          const transcript = result[0]?.transcript?.trim();
          if (!transcript) continue;
          if (result.isFinal) {
            finalTranscriptRef.current = [
              finalTranscriptRef.current,
              transcript,
            ]
              .filter(Boolean)
              .join(' ');
          } else {
            interimTranscript += `${transcript} `;
          }
        }
        interimTranscriptRef.current = interimTranscript.trim();
        const recognizedText = [
          baseTextRef.current,
          finalTranscriptRef.current,
          interimTranscriptRef.current,
        ]
          .filter(Boolean)
          .join(' ');
        setInputText(recognizedText);
      };
      recognition.onerror = (event) => {
        if (event.error === 'no-speech') {
          setSpeechStatus('No se detectó voz; sigo escuchando. Habla cuando estés listo.');
          return;
        }

        shouldListenRef.current = false;
        if (restartTimerRef.current) {
          clearTimeout(restartTimerRef.current);
          restartTimerRef.current = null;
        }
        setIsListening(false);
        setSpeechStatus(null);
        const errorMessages: Record<string, string> = {
          'not-allowed': 'No se concedió permiso para usar el micrófono. Puedes escribir tu consulta.',
          'service-not-allowed': 'El navegador bloqueó el reconocimiento de voz. Puedes escribir tu consulta.',
          'audio-capture': 'No encontramos un micrófono disponible. Puedes escribir tu consulta.',
          network: 'No se pudo completar el dictado por voz. Revisa tu conexión o escribe tu consulta.',
        };
        setSpeechError(
          errorMessages[event.error] || 'No pudimos iniciar el dictado. Puedes escribir tu consulta.'
        );
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        if (!shouldListenRef.current) {
          setIsListening(false);
          setSpeechStatus(null);
          return;
        }
        finalTranscriptRef.current = [
          finalTranscriptRef.current,
          interimTranscriptRef.current,
        ]
          .filter(Boolean)
          .join(' ');
        interimTranscriptRef.current = '';
        setInputText(
          [baseTextRef.current, finalTranscriptRef.current]
            .filter(Boolean)
            .join(' ')
        );
        setSpeechStatus('Sigo escuchando…');
        restartTimerRef.current = setTimeout(() => {
          if (!shouldListenRef.current) return;
          startRecognition();
        }, 250);
      };
      try {
        recognition.start();
      } catch {
        recognitionRef.current = null;
        shouldListenRef.current = false;
        setIsListening(false);
        setSpeechStatus(null);
        setSpeechError('No pudimos iniciar el micrófono. Inténtalo nuevamente o escribe tu consulta.');
      }
    };

    startRecognition();
  };

  useEffect(
    () => () => {
      shouldListenRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      }
    },
    []
  );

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
      timestamp: Date.now(),
    };

    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    setIsLoading(true);

    try {
      const response = await sendAgentMessage(text, updatedHistory, pois);

      const botMessageId = `bot-${Date.now()}`;
      const botMessage: AgentChatMessage = {
        id: botMessageId,
        role: 'model',
        content: response.reply,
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
