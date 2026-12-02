import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { platformApi } from '@/services/api';

import defaults from '@/data/languages.json';

interface Language {
  id?: string;
  _id?: string;
  code: string;
  name: string;
  native_name: string;
  flag_emoji: string | null;
  is_active: boolean;
  translations?: Record<string, string>;
}

interface LanguageContextType {
  currentLanguage: string;
  setCurrentLanguage: (code: string) => void;
  languages: Language[];
  loading: boolean;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [currentLanguage, setCurrentLanguage] = useState(() => {
    return localStorage.getItem('preferred-language') || 'en';
  });
  const [languages, setLanguages] = useState<Language[]>(defaults);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    platformApi
      .getLanguages()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          if (res.data.length) {
            const active = res.data.filter((item: Language) => item.is_active !== false).map((item: Language) => ({
              ...item, translations: { ...defaults.find((lang) => lang.code === item.code)?.translations, ...item.translations },
            }));
            if (active.length) {
              setLanguages(active);
              setCurrentLanguage((code) => active.some((lang: Language) => lang.code === code) ? code : active[0].code);
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    localStorage.setItem('preferred-language', currentLanguage);
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  const t = (key: string, fallback?: string) => {
    const activeLang = languages.find((l) => l.code === currentLanguage);
    const englishLang = languages.find((l) => l.code === 'en');
    return activeLang?.translations?.[key] || englishLang?.translations?.[key] || fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ currentLanguage, setCurrentLanguage, languages, loading, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
