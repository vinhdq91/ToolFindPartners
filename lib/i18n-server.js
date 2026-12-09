// Server side: read the staff member's language from their browser cookie.
import { cookies } from 'next/headers';
import { LANG_COOKIE, makeT, normLang } from './i18n';

export async function getLang() {
  const store = await cookies();
  return normLang(store.get(LANG_COOKIE)?.value);
}

export async function getT() {
  return makeT(await getLang());
}
