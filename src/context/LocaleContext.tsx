import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Locale } from '@shared/types';
import { TRANSLATIONS, type Translations } from '@/i18n/translations';

const STORAGE_KEY = 'woopy_papi_locale';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: Translations;
  formatPrice: (amountUzs: number) => string;
  pickText: (ru: string, uz: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    return saved === 'uz' ? 'uz' : 'ru';
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LocaleContextValue>(() => {
    const t = TRANSLATIONS[locale];
    return {
      locale,
      setLocale: setLocaleState,
      t,
      formatPrice: (amountUzs: number) =>
        `${amountUzs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${t.currency}`,
      pickText: (ru: string, uz: string) => (locale === 'uz' && uz.trim() ? uz : ru),
    };
  }, [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside LocaleProvider');
  return ctx;
}
