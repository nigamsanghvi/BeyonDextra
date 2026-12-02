import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AccessibilitySettings, defaultAccessibilitySettings } from '@/types/accessibility';
import { userApi } from '@/services/api';

interface AccessibilityContextType {
  settings: AccessibilitySettings;
  updateSetting: <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => void;
  resetSettings: () => void;
  speak: (text: string, requested?: boolean) => void;
  stopSpeaking: () => void;
  isSpeaking: boolean;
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

    root.classList.toggle('high-contrast', settings.highContrast);
    root.classList.toggle('colorblind-friendly', settings.colorBlindMode);
    root.classList.toggle('dyslexia-friendly', settings.dyslexiaFont);
    root.classList.toggle('enhanced-focus', settings.focusHighlight);
    root.classList.toggle('large-text', settings.largeText);
    root.classList.toggle('increased-spacing', settings.increasedSpacing);
    root.classList.toggle('reduce-motion', settings.reduceMotion);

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
      const next = { ...prev, [key]: value };
      persistToBackend(next);
      return next;
    });
  };

  const resetSettings = () => {
    setSettings(defaultAccessibilitySettings);
    localStorage.removeItem(STORAGE_KEY);
    persistToBackend(defaultAccessibilitySettings);
  };

  const speak = (text: string, requested = false) => {
    if ((!requested && !settings.textToSpeech) || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <AccessibilityContext.Provider
      value={{
        settings,
        updateSetting,
        resetSettings,
        speak,
        stopSpeaking,
        isSpeaking,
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
