import React, { useState, useRef, useEffect } from 'react';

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

export function useDictation(inputText: string, setInputText: React.Dispatch<React.SetStateAction<string>>) {
  const [isListening, setIsListening] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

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

  return { isListening, speechStatus, speechError, stopListening, startListening, shouldListenRef };
}
