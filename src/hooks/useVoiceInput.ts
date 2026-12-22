import { useCallback, useEffect, useRef, useState } from 'react';
import { saldoApi } from '../api/bridge';
import type { VoiceEntryDraft } from '../api/types';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/**
 * Handles microphone speech recognition (pt-BR) with graceful manual text fallback
 * and parses transcripts via Rust's deterministic `parse_voice_entry` command.
 */
export function useVoiceInput() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState<VoiceEntryDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const parseText = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) {
      setDraft(null);
      return;
    }
    try {
      const parsed = await saldoApi.parseVoiceEntry(clean);
      setDraft(parsed);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const startListening = useCallback(() => {
    setError(null);
    if (!speechSupported) {
      setError('Microfone indisponível neste ambiente — digite ou cole a frase abaixo.');
      return;
    }
    const ctor = (
      window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }
    ).SpeechRecognition ??
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionLike;
        }
      ).webkitSpeechRecognition;

    if (!ctor) return;
    const rec = new ctor();
    rec.lang = 'pt-BR';
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let text = '';
      for (let i = 0; i < ev.results.length; i++) {
        text += ev.results[i][0]?.transcript ?? '';
      }
      setTranscript(text);
      void parseText(text);
    };
    rec.onerror = (ev) => {
      setListening(false);
      setError(
        ev.error === 'not-allowed'
          ? 'Permissão de microfone negada. Libere o acesso ou digite a frase.'
          : 'Não foi possível captar áudio. Tente falar novamente ou digite abaixo.',
      );
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }, [speechSupported, parseText]);

  const stopListening = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
    setTranscript('');
    setDraft(null);
    setError(null);
  }, []);

  useEffect(() => () => recRef.current?.stop(), []);

  return {
    speechSupported,
    listening,
    transcript,
    setTranscript: (text: string) => {
      setTranscript(text);
      void parseText(text);
    },
    draft,
    error,
    startListening,
    stopListening,
    reset,
  };
}
