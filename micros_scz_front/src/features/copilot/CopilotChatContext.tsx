import type { AgentChatMessage } from './chat.ts';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { fetchApiHealth } from '../../api/session.ts';

interface CopilotChatContextValue {
  geminiAvailable: boolean;
  messages: AgentChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<AgentChatMessage[]>>;
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

const CopilotChatContext = createContext<CopilotChatContextValue | null>(null);

export function CopilotChatProvider({ children }: { children: React.ReactNode }) {
  const [geminiAvailable, setGeminiAvailable] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    fetchApiHealth(request.signal)
      .then(health => {
        if (!request.signal.aborted) setGeminiAvailable(health.geminiEnabled === true);
      })
      .catch(() => { /* El modo local no requiere conexión. */ });
    return () => request.abort();
  }, []);
  const [messages, setMessages] = useState<AgentChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      content:
        '¡Hola! Soy SIMU scz, tu copiloto de micros en Santa Cruz. Puedo calcular tus rutas de micro, buscar qué líneas pasan cerca, mostrarte recorridos en el mapa o activar tu alarma de bajada por GPS. ¿A dónde te gustaría ir?',
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  return (
    <CopilotChatContext.Provider
      value={{
        geminiAvailable,
        messages,
        setMessages,
        inputText,
        setInputText,
        isLoading,
        setIsLoading,
      }}
    >
      {children}
    </CopilotChatContext.Provider>
  );
}

export function useCopilotChat() {
  const context = useContext(CopilotChatContext);
  if (!context) {
    throw new Error('useCopilotChat must be used within CopilotChatProvider.');
  }
  return context;
}
