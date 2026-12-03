import { useState, useRef, useCallback, useEffect } from 'react';
import { resolveSpeechLocale, speakTextChunked, stopSpeechSynthesis } from '@/lib/speech';

// SpeechRecognition type definitions for standard & webkit implementations
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event & { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function useVoice() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTranscriptRef = useRef<string>('');
  const interimTranscriptRef = useRef<string>('');
  const deliveredRef = useRef<boolean>(false);

  // 1. Text-to-Speech (TTS) using chunked Web Speech Synthesis API
  const playText = useCallback(async (text: string) => {
    if (!text.trim()) return;
    if (!('speechSynthesis' in window)) {
      console.warn('SpeechSynthesis is not supported in this browser.');
      return;
    }
    speakTextChunked(text, {
      rate: 1.0,
      pitch: 1.0,
      onStart: () => setIsPlaying(true),
      onEnd: () => setIsPlaying(false),
      onError: () => setIsPlaying(false),
    });
  }, []);

  const stopPlaying = useCallback(() => {
    stopSpeechSynthesis();
    setIsPlaying(false);
  }, []);

  // 2. Speech-to-Text (STT) with live interim capture & non-empty fallback on stop
  const startRecording = useCallback(
    (
      onTranscript: (text: string) => void,
      onError: (message: string) => void,
      continuous = true,
      onInterim?: (liveText: string) => void
    ) => {
      if (recognitionRef.current) return;
      const browser = window as Window & {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        onError('Speech recognition requires Chrome or Edge over localhost/HTTPS.');
        return;
      }

      const recognition = new SpeechRecognition();
      finalTranscriptRef.current = '';
      interimTranscriptRef.current = '';
      deliveredRef.current = false;
      setInterimTranscript('');

      recognition.continuous = continuous;
      recognition.interimResults = true;
      recognition.lang = resolveSpeechLocale();

      let failed = false;

      recognition.onresult = (event) => {
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finalText += (finalText ? ' ' : '') + text.trim();
          } else {
            interimText += (interimText ? ' ' : '') + text.trim();
          }
        }
        finalTranscriptRef.current = finalText;
        interimTranscriptRef.current = interimText;
        const combined = [finalText, interimText].filter(Boolean).join(' ').trim();
        setInterimTranscript(combined);
        onInterim?.(combined);

        // In single-utterance mode (continuous=false), deliver immediately once finalized
        if (!continuous && finalText && !deliveredRef.current) {
          deliveredRef.current = true;
          onTranscript(finalText);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted') return;
        failed = true;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          onError('Microphone permission denied. Allow mic access in your browser address bar.');
        } else if (event.error === 'audio-capture') {
          onError('No microphone found. Check your audio input device.');
        } else if (event.error === 'network') {
          onError('Speech recognition network service is unreachable. Check your internet connection.');
        } else if (event.error === 'no-speech') {
          onError('No speech was detected. Speak clearly near your microphone and try again.');
        } else {
          onError(`Speech recognition stopped (${event.error}). Try again or type your message.`);
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsRecording(false);
        setIsProcessing(false);
        setInterimTranscript('');
        if (failed || deliveredRef.current) return;

        // Fall back to interim transcript if user stopped before browser finalized the phrase
        const transcript = (
          finalTranscriptRef.current ||
          interimTranscriptRef.current
        ).trim();
        if (transcript) {
          deliveredRef.current = true;
          onTranscript(transcript);
        } else {
          onError('No speech was detected. Try speaking again or type your message.');
        }
      };

      try {
        recognition.start();
        recognitionRef.current = recognition;
        setIsRecording(true);
      } catch {
        onError('Could not start dictation. Check microphone access or type your message.');
      }
    },
    []
  );

  const stopRecording = useCallback(() => {
    if (!recognitionRef.current) return;
    setIsProcessing(true);
    try {
      recognitionRef.current.stop();
    } catch {
      recognitionRef.current = null;
      setIsRecording(false);
      setIsProcessing(false);
    }
  }, []);

  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      if (recognition) {
        recognition.onend = null;
        recognition.onerror = null;
        recognition.onresult = null;
        recognitionRef.current = null;
        recognition.abort();
      }
    },
    []
  );

  return {
    isPlaying,
    isRecording,
    isProcessing,
    interimTranscript,
    playText,
    stopPlaying,
    startRecording,
    stopRecording,
  };
}
