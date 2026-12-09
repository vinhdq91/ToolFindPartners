// Staff tool languages: Vietnamese (default) and English.
// Texts in the code are written in English; VI holds the Vietnamese for each one.
// t('Save') -> 'Lưu' in Vietnamese, 'Save' in English. {name} parts are filled in: t('Hi {name}', { name }).
import { VI } from './i18n-vi';

export const DEFAULT_LANG = 'vi';
export const LANG_COOKIE = 'lang';
export const normLang = (value) => (value === 'en' ? 'en' : 'vi');

const debug = process.env.NEXT_PUBLIC_I18N_DEBUG === '1';

export function translate(lang, text, vars) {
  let out = text;
  if (lang === 'vi') {
    if (Object.hasOwn(VI, text)) out = VI[text];
    else if (debug) console.warn('[i18n missing]', JSON.stringify(text));
  }
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? '') : m));
  return out;
}

export const makeT = (lang) => (text, vars) => translate(lang, text, vars);

// For dates: "9 Dec 2026" in English, "9 thg 12, 2026" in Vietnamese
export const dateLocale = (lang) => (lang === 'en' ? 'en-GB' : 'vi-VN');
