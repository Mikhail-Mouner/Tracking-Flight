import { useCallback, useMemo } from 'react';
import { useSettings } from '@/hooks/useStore';
import {
  DEFAULT_LANGUAGE,
  dirFor,
  isLanguage,
  translate,
} from '@/lib/i18n';
import type { Language, TranslationParams } from '@/lib/i18n';

export interface UseI18n {
  t: (key: string, params?: TranslationParams) => string;
  language: Language;
  dir: 'ltr' | 'rtl';
}

export function useI18n(): UseI18n {
  const { settings } = useSettings();
  const language: Language = isLanguage(settings.language)
    ? settings.language
    : DEFAULT_LANGUAGE;
  const dir = dirFor(language);

  const t = useCallback(
    (key: string, params?: TranslationParams) => translate(language, key, params),
    [language],
  );

  return useMemo(() => ({ t, language, dir }), [t, language, dir]);
}
