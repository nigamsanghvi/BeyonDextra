import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { AccessibilitySettings, defaultAccessibilitySettings } from '@/types/accessibility';
import { userApi } from '@/services/api';
import { speakTextChunked, stopSpeechSynthesis } from '@/lib/speech';

interface AccessibilityContextType {
  settings: AccessibilitySettings;
  updateSetting: <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => void;
  resetSettings: () => void;
  speak: (text: string, requested?: boolean) => void;
  pauseSpeaking: () => void;
  resumeSpeaking: () => void;
  stopSpeaking: () => void;
  speakSelectedText: () => boolean;
  isSpeaking: boolean;
  isPaused: boolean;
  speechSupported: boolean;
  availableVoices: SpeechSynthesisVoice[];
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

const STORAGE_KEY = 'beyondextra-accessibility-settings';

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          return { ...defaultAccessibilitySettings, ...JSON.parse(stored) };
        } catch {
          return defaultAccessibilitySettings;
        }
      }
    }
    return defaultAccessibilitySettings;
  });

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [speechSupported]);

  // Sync settings from MongoDB when AuthContext logs in / fetches /auth/me
  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<Partial<AccessibilitySettings>>;
      if (custom.detail) {
        setSettings((prev) => ({ ...prev, ...custom.detail }));
      }
    };
    window.addEventListener('beyondextra-sync-accessibility', handler);
    return () => window.removeEventListener('beyondextra-sync-accessibility', handler);
  }, []);

  // Apply settings to document
  useEffect(() => {
    const root = document.documentElement;

    root.classList.toggle('dark', settings.themeMode === 'dark');
    root.classList.toggle('high-contrast', settings.highContrast);
    root.classList.toggle('colorblind-friendly', settings.colorBlindMode);
    root.classList.toggle('dyslexia-friendly', settings.dyslexiaFont);
    root.classList.toggle('enhanced-focus', settings.focusHighlight);
    root.classList.toggle('keyboard-assist', settings.keyboardAssist || settings.focusHighlight);

    const fontSize = settings.fontSize || (settings.largeText ? 'large' : 'normal');
    root.classList.toggle('font-small', fontSize === 'small');
    root.classList.toggle('font-large', fontSize === 'large');
    root.classList.toggle('large-text', fontSize === 'large' || settings.largeText);
    root.classList.toggle('font-xlarge', fontSize === 'xlarge');

    const spacing = settings.lineSpacing || (settings.increasedSpacing ? 'loose' : 'normal');
    root.classList.toggle('spacing-relaxed', spacing === 'relaxed');
    root.classList.toggle('spacing-loose', spacing === 'loose');
    root.classList.toggle('increased-spacing', spacing !== 'normal' || settings.increasedSpacing);

    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.classList.toggle('sr-optimized', settings.screenReaderOptimized);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches && !settings.reduceMotion) {
      setSettings((prev) => ({ ...prev, reduceMotion: true }));
    }
  }, []);

  const persistToBackend = (next: AccessibilitySettings) => {
    if (localStorage.getItem('beyondextra_token')) {
      userApi.updateAccessibility(next).catch(() => {});
    }
  };

  const updateSetting = <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    setSettings((prev) => {
      const next: AccessibilitySettings = { ...prev, [key]: value };
      if (key === 'fontSize') next.largeText = value === 'large' || value === 'xlarge';
      else if (key === 'largeText') next.fontSize = value ? 'large' : 'normal';
      if (key === 'lineSpacing') next.increasedSpacing = value !== 'normal';
      else if (key === 'increasedSpacing') next.lineSpacing = value ? 'loose' : 'normal';
      if (key === 'focusHighlight') next.keyboardAssist = Boolean(value);
      persistToBackend(next);
      return next;
    });
  };

  const resetSettings = () => {
    setSettings(defaultAccessibilitySettings);
    localStorage.removeItem(STORAGE_KEY);
    persistToBackend(defaultAccessibilitySettings);
  };

  const speak = useCallback(
    (text: string, requested = false) => {
      if (!requested && !settings.textToSpeech) return;
      speakTextChunked(text, {
        rate: Number(settings.speechRate) || 0.95,
        pitch: 1,
        locale: settings.speechLang || 'en-US',
        onStart: () => {
          setIsSpeaking(true);
          setIsPaused(false);
        },
        onEnd: () => {
          setIsSpeaking(false);
          setIsPaused(false);
        },
        onError: () => {
          setIsSpeaking(false);
          setIsPaused(false);
        },
      });
    },
    [settings.textToSpeech, settings.speechRate, settings.speechLang]
  );

  const pauseSpeaking = useCallback(() => {
    if (speechSupported && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [speechSupported]);

  const resumeSpeaking = useCallback(() => {
    if (speechSupported && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, [speechSupported]);

  const stopSpeaking = useCallback(() => {
    stopSpeechSynthesis();
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const speakSelectedText = useCallback((): boolean => {
    const selected = window.getSelection()?.toString()?.trim() || '';
    if (!selected || !speechSupported) return false;
    speak(selected, true);
    return true;
  }, [speak, speechSupported]);

  useEffect(() => {
    if (!settings.textToSpeech && isSpeaking) {
      stopSpeaking();
    }
  }, [settings.textToSpeech]);

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        updateSetting,
        resetSettings,
        speak,
        pauseSpeaking,
        resumeSpeaking,
        stopSpeaking,
        speakSelectedText,
        isSpeaking,
        isPaused,
        speechSupported,
        availableVoices,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
}
