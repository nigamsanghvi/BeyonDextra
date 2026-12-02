import { useState, useRef, useCallback, useEffect } from 'react';

// SpeechRecognition type definitions for standard & webkit implementations
interface SpeechRecognitionEvent extends Event {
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

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const transcriptAccumulatorRef = useRef<string>('');

  // 1. Text-to-Speech (TTS) using Browser Web Speech Synthesis API
  const playText = useCallback(async (text: string) => {
    if (!text.trim()) return;

    if (!('speechSynthesis' in window)) {
      console.warn('SpeechSynthesis is not supported in this browser.');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      setIsPlaying(true);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;

      // Select natural English voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('David')));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('Error with SpeechSynthesis:', error);
      setIsPlaying(false);
    }
  }, []);

  const stopPlaying = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  }, []);

  const startRecording = useCallback((
    onTranscript: (text: string) => void,
    onError: (message: string) => void,
    continuous = true,
  ) => {
    if (recognitionRef.current) return;
    const browser = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRecognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onError('Speech recognition is unavailable in this browser. You can type your message.');
      return;
    }

    const recognition = new SpeechRecognition();
    transcriptAccumulatorRef.current = '';
    recognition.continuous = continuous;
    recognition.interimResults = false;
    recognition.lang = document.documentElement.lang || 'en-US';
    let failed = false;

    recognition.onresult = (event) => {
      transcriptAccumulatorRef.current = Array.from(event.results)
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript)
        .join(' ');
    };
    recognition.onerror = (event) => {
      failed = true;
      onError(event.error === 'not-allowed'
        ? 'Allow microphone access in your browser to use dictation.'
        : event.error === 'no-speech'
          ? 'No speech was detected. Try again or type your message.'
          : 'Speech recognition stopped. Try again or type your message.');
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsRecording(false);
      setIsProcessing(false);
      if (failed) return;
      const transcript = transcriptAccumulatorRef.current.trim();
      if (transcript) onTranscript(transcript);
      else onError('No speech was detected. Try again or type your message.');
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsRecording(true);
    } catch {
      onError('Could not start dictation. Check microphone access or type your message.');
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (!recognitionRef.current) return;
    recognitionRef.current.stop();
    setIsProcessing(true);
  }, []);

  useEffect(() => () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;
    recognition.onend = null;
    recognition.onerror = null;
    recognition.onresult = null;
    recognitionRef.current = null;
    recognition.abort();
  }, []);

  return {
    isPlaying,
    isRecording,
    isProcessing,
    playText,
    stopPlaying,
    startRecording,
    stopRecording,
  };
}
