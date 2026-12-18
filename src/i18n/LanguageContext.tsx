import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  type AppLanguage,
  LANGUAGE_OPTIONS,
  type PortalTranslations,
  TRANSLATIONS,
} from './translations';

const STORAGE_KEY = 'digweb_portal_lang';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: PortalTranslations;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'gu' || saved === 'hi') {
      return saved;
    }
  } catch {
    // Ignore storage access issues
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(getInitialLanguage);

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage access issues
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      language: 'en',
      setLanguage: () => {},
      t: TRANSLATIONS.en,
    };
  }
  return ctx;
}

export const LanguageSwitcher: React.FC<{
  variant?: 'dark' | 'light';
}> = ({ variant = 'light' }) => {
  const { language, setLanguage, t } = useLanguage();

  const containerCls =
    variant === 'dark'
      ? 'inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 p-1'
      : 'inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1';

  return (
    <div
      role="group"
      aria-label={t.languageLabel}
      className={containerCls}
    >
      {LANGUAGE_OPTIONS.map((opt) => {
        const active = language === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            aria-pressed={active}
            onClick={() => setLanguage(opt.code)}
            className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              active
                ? variant === 'dark'
                  ? 'bg-[#C9A24A] text-[#080F1E]'
                  : 'bg-[#0B1426] text-white'
                : variant === 'dark'
                ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                : 'text-slate-600 hover:text-[#0B1426]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
