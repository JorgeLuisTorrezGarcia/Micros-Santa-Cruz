import React from 'react';
import { Send, Mic, MicOff } from 'lucide-react';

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

export function ChatComposer({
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
          maxLength={2000}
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
