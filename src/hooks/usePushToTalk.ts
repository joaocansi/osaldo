import { useCallback, useEffect, useRef, useState } from 'react';
import { saldoApi } from '../api/bridge';
import type { AiVoicePlanResponse } from '../api/types';
import { triggerHaptic } from '../utils/haptics';

interface AndroidSpeechBridge {
  isSupported?: () => boolean;
  hasPermission?: () => boolean;
  requestPermission?: () => void;
  startListening?: () => string;
  stopListening?: () => void;
  cancel?: () => void;
}

declare global {
  interface Window {
    __SALDO_ANDROID_SPEECH__?: AndroidSpeechBridge;
    __saldoOnSpeechReady?: () => void;
    __saldoOnSpeechPartial?: (text: string) => void;
    __saldoOnSpeechResult?: (text: string) => void;
    __saldoOnSpeechEnd?: () => void;
    __saldoOnSpeechError?: (code: string, message: string) => void;
    __saldoOnSpeechPermission?: (granted: boolean) => void;
  }
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  [index: number]: { transcript: string } | undefined;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function getSpeechCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function getAndroidSpeech(): AndroidSpeechBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = window.__SALDO_ANDROID_SPEECH__;
  if (bridge && typeof bridge.startListening === 'function') {
    return bridge;
  }
  return null;
}

interface UsePushToTalkOptions {
  onPlanReady: (plan: AiVoicePlanResponse) => void;
  onFallbackManualVoice: () => void;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
}

/**
 * WhatsApp-style hold-to-record speech capture hook for the floating Mobile Microphone FAB.
 * - On Android Tauri: uses native `android.speech.SpeechRecognizer` via `__SALDO_ANDROID_SPEECH__`
 *   for reliable pt-BR partial & final speech recognition with runtime RECORD_AUDIO permission.
 * - On Web/iOS: falls back to `SpeechRecognition` / `webkitSpeechRecognition`.
 * - On environments without speech capture (e.g. Linux desktop simulator): opens `VoiceEntryModal`
 *   so multi-action AI flows can still be tested seamlessly.
 */
export function usePushToTalk({
  onPlanReady,
  onFallbackManualVoice,
  onNotice,
  onError,
}: UsePushToTalkOptions) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [cancelledBySlide, setCancelledBySlide] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');

  const modeRef = useRef<'none' | 'android' | 'web'>('none');
  const webRecRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef('');
  const timerRef = useRef<number | null>(null);
  const endResolverRef = useRef<(() => void) | null>(null);
  const activeSessionRef = useRef(0);

  const hasNativeOrWebSpeech = Boolean(getAndroidSpeech() || getSpeechCtor());

  const clearClock = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearAndroidCallbacks = useCallback(() => {
    if (typeof window === 'undefined') return;
    delete window.__saldoOnSpeechReady;
    delete window.__saldoOnSpeechPartial;
    delete window.__saldoOnSpeechResult;
    delete window.__saldoOnSpeechEnd;
    delete window.__saldoOnSpeechError;
    delete window.__saldoOnSpeechPermission;
  }, []);

  const startRecording = useCallback((): boolean => {
    const androidSpeech = getAndroidSpeech();

    // 1. Native Android SpeechRecognizer (primary path on Android devices)
    if (androidSpeech) {
      activeSessionRef.current += 1;
      const sessionId = activeSessionRef.current;

      window.__saldoOnSpeechPermission = (granted: boolean) => {
        if (granted) {
          onNotice('Microfone autorizado! Agora segure o botão para falar.');
        } else {
          onError('Permissão de microfone negada. Libere nas configurações do aparelho.');
        }
      };

      const status = androidSpeech.startListening?.() ?? 'unsupported';
      if (status === 'permission_requested') {
        onNotice('Autorize o acesso ao microfone para falar.');
        return false;
      }
      if (status === 'unsupported') {
        onFallbackManualVoice();
        return false;
      }

      modeRef.current = 'android';
      transcriptRef.current = '';
      setLiveTranscript('');
      setCancelledBySlide(false);
      setElapsedSec(0);
      setRecording(true);

      clearClock();
      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);

      window.__saldoOnSpeechPartial = (text: string) => {
        if (sessionId !== activeSessionRef.current) return;
        transcriptRef.current = text.trim();
        setLiveTranscript(transcriptRef.current);
      };

      window.__saldoOnSpeechResult = (text: string) => {
        if (sessionId !== activeSessionRef.current) return;
        const clean = text.trim();
        if (clean) {
          transcriptRef.current = clean;
          setLiveTranscript(clean);
        }
        endResolverRef.current?.();
        endResolverRef.current = null;
      };

      window.__saldoOnSpeechError = (code: string, message: string) => {
        if (sessionId !== activeSessionRef.current) return;
        if (code === 'client') return;
        if (endResolverRef.current) {
          // User already released the button; resolve immediately using any partial transcript.
          endResolverRef.current();
          endResolverRef.current = null;
          return;
        }
        if (code === 'no_match' || code === 'no_speech') return;
        clearClock();
        setRecording(false);
        modeRef.current = 'none';
        onError(message || 'Não foi possível captar áudio.');
      };

      return true;
    }

    // 2. Web Speech API fallback (Chrome / Safari / iOS)
    const ctor = getSpeechCtor();
    if (!ctor) {
      onFallbackManualVoice();
      return false;
    }

    activeSessionRef.current += 1;
    const sessionId = activeSessionRef.current;
    modeRef.current = 'web';
    transcriptRef.current = '';
    setLiveTranscript('');
    setCancelledBySlide(false);
    setElapsedSec(0);
    setRecording(true);

    clearClock();
    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);

    try {
      const rec = new ctor();
      rec.lang = 'pt-BR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (ev) => {
        if (sessionId !== activeSessionRef.current) return;
        let combined = '';
        for (let i = 0; i < ev.results.length; i += 1) {
          const piece = ev.results[i]?.[0]?.transcript ?? '';
          if (piece) {
            combined += (combined ? ' ' : '') + piece.trim();
          }
        }
        transcriptRef.current = combined.trim();
        setLiveTranscript(transcriptRef.current);
      };
      rec.onerror = (ev) => {
        if (sessionId !== activeSessionRef.current) return;
        if (ev.error === 'aborted' || ev.error === 'no-speech') return;
        clearClock();
        setRecording(false);
        webRecRef.current = null;
        modeRef.current = 'none';
        endResolverRef.current?.();
        endResolverRef.current = null;
        onError(
          ev.error === 'not-allowed'
            ? 'Permissão de microfone negada. Libere o acesso para gravar áudio.'
            : 'Não foi possível captar áudio. Tente novamente.',
        );
      };
      rec.onend = () => {
        if (sessionId !== activeSessionRef.current) return;
        endResolverRef.current?.();
        endResolverRef.current = null;
      };
      webRecRef.current = rec;
      rec.start();
      return true;
    } catch {
      clearClock();
      setRecording(false);
      webRecRef.current = null;
      modeRef.current = 'none';
      onFallbackManualVoice();
      return false;
    }
  }, [clearClock, onError, onFallbackManualVoice, onNotice]);

  const cancelRecording = useCallback(() => {
    activeSessionRef.current += 1;
    clearClock();
    setRecording(false);
    setCancelledBySlide(false);
    setElapsedSec(0);
    setLiveTranscript('');
    transcriptRef.current = '';

    const mode = modeRef.current;
    modeRef.current = 'none';

    if (mode === 'android') {
      getAndroidSpeech()?.cancel?.();
      clearAndroidCallbacks();
    } else if (mode === 'web') {
      const rec = webRecRef.current;
      webRecRef.current = null;
      try {
        if (rec?.abort) rec.abort();
        else rec?.stop();
      } catch {
        // Ignore stop errors on already-ended sessions.
      }
    }

    triggerHaptic('selection');
    onNotice('Gravação cancelada.');
  }, [clearAndroidCallbacks, clearClock, onNotice]);

  const releaseAndProcess = useCallback(
    async (cancelled: boolean) => {
      if (cancelled) {
        cancelRecording();
        return;
      }

      const sessionId = activeSessionRef.current;
      const mode = modeRef.current;
      modeRef.current = 'none';
      clearClock();
      setRecording(false);
      setCancelledBySlide(false);

      if (mode === 'android') {
        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            endResolverRef.current = null;
            resolve();
          };
          endResolverRef.current = finish;
          // Give Android SpeechRecognizer up to 2.2s to deliver final results after stopListening().
          window.setTimeout(finish, 2200);
          getAndroidSpeech()?.stopListening?.();
        });
        clearAndroidCallbacks();
      } else if (mode === 'web') {
        const rec = webRecRef.current;
        webRecRef.current = null;
        if (rec) {
          await new Promise<void>((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              endResolverRef.current = null;
              resolve();
            };
            endResolverRef.current = finish;
            window.setTimeout(finish, 500);
            try {
              rec.stop();
            } catch {
              finish();
            }
          });
        }
      }

      if (sessionId !== activeSessionRef.current) return;
      const finalText = transcriptRef.current.trim();
      if (!finalText) {
        setLiveTranscript('');
        onNotice('Nenhum áudio detectado. Segure o microfone e fale o comando.');
        return;
      }

      triggerHaptic('light');
      setProcessing(true);
      try {
        const plan = await saldoApi.processVoiceActions(finalText);
        if (sessionId !== activeSessionRef.current) return;
        onPlanReady(plan);
      } catch (err) {
        if (sessionId !== activeSessionRef.current) return;
        onError(err instanceof Error ? err.message : String(err));
      } finally {
        if (sessionId === activeSessionRef.current) {
          setProcessing(false);
          setLiveTranscript('');
        }
      }
    },
    [cancelRecording, clearAndroidCallbacks, clearClock, onError, onNotice, onPlanReady],
  );

  useEffect(() => {
    return () => {
      activeSessionRef.current += 1;
      clearClock();
      clearAndroidCallbacks();
      if (modeRef.current === 'android') {
        getAndroidSpeech()?.cancel?.();
      }
      try {
        webRecRef.current?.abort?.();
        webRecRef.current?.stop();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [clearAndroidCallbacks, clearClock]);

  return {
    hasNativeOrWebSpeech,
    recording,
    processing,
    cancelledBySlide,
    setCancelledBySlide,
    elapsedSec,
    liveTranscript,
    startRecording,
    releaseAndProcess,
    cancelRecording,
  };
}
