import type { AgentChatMessage, AgentFunctionCall } from './chat.ts';
import React from 'react';
import {
  Sparkles,
  Navigation,
  Compass,
  Bus,
  BellRing,
  Building,
  ArrowRight,
  Bot,
  User,
} from 'lucide-react';

interface ChatMessagesViewProps {
  messages: AgentChatMessage[];
  isLoading: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  executeFunctionCall: (fc: AgentFunctionCall, messageId: string) => void;
}

export function ChatMessagesView({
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
