'use client';

// Browser side: gives client components the language and t() via useT().
import { createContext, useContext, useMemo } from 'react';
import { makeT, DEFAULT_LANG } from '../lib/i18n';

const LangContext = createContext(DEFAULT_LANG);

export function LangProvider({ lang, children }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

export function useT() {
  const lang = useContext(LangContext);
  return useMemo(() => makeT(lang), [lang]);
}
