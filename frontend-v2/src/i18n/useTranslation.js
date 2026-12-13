import { useSession } from '../context/SessionContext';
import { LANG_MAP, translations } from './translations';

export function useTranslation() {
  const { prefs } = useSession();
  const lang = LANG_MAP[String(prefs?.language || 'en').toLowerCase()] || 'en';
  const dict = translations[lang] || translations.en;

  const t = (key) => {
    const parts = key.split('.');
    let cur = dict;
    for (const p of parts) {
      cur = cur?.[p];
    }
    if (typeof cur === 'string') return cur;

    // Fallback to English
    let fb = translations.en;
    for (const p of parts) {
      fb = fb?.[p];
    }
    return typeof fb === 'string' ? fb : key;
  };

  return { t, lang };
}

export default useTranslation;
