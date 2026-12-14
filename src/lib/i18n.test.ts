import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  dirFor,
  getI18nLanguage,
  isLanguage,
  monthName,
  progressText,
  setI18nLanguage,
  t,
  translate,
} from '@/lib/i18n';

describe('i18n language metadata', () => {
  it('defaults to English', () => {
    expect(DEFAULT_LANGUAGE).toBe('en');
  });

  it('exposes both supported languages', () => {
    expect(LANGUAGES.map((language) => language.value)).toEqual(['en', 'ar']);
  });

  it('validates language codes', () => {
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('ar')).toBe(true);
    expect(isLanguage('fr')).toBe(false);
    expect(isLanguage(undefined)).toBe(false);
    expect(isLanguage(null)).toBe(false);
  });

  it('maps languages to writing direction', () => {
    expect(dirFor('en')).toBe('ltr');
    expect(dirFor('ar')).toBe('rtl');
  });
});

describe('translate', () => {
  it('returns English copy', () => {
    expect(translate('en', 'nav.dashboard')).toBe('Dashboard');
  });

  it('returns Arabic copy', () => {
    expect(translate('ar', 'nav.dashboard')).toBe('لوحة التحكم');
  });

  it('interpolates parameters', () => {
    expect(translate('en', 'dual.terminal', { terminal: '3' })).toBe('Terminal 3');
    expect(translate('ar', 'dual.terminal', { terminal: '3' })).toBe('الصالة 3');
  });

  it('leaves unknown placeholders intact', () => {
    expect(translate('en', 'dual.terminal', {})).toBe('Terminal {terminal}');
  });

  it('falls back to the key when a translation is missing', () => {
    expect(translate('en', 'not.a.real.key')).toBe('not.a.real.key');
    expect(translate('ar', 'not.a.real.key')).toBe('not.a.real.key');
  });
});

describe('current language helpers', () => {
  it('tracks and uses the active language', () => {
    setI18nLanguage('ar');
    expect(getI18nLanguage()).toBe('ar');
    expect(t('nav.dashboard')).toBe('لوحة التحكم');

    setI18nLanguage('en');
    expect(getI18nLanguage()).toBe('en');
    expect(t('nav.dashboard')).toBe('Dashboard');
  });
});

describe('monthName', () => {
  it('localizes month names', () => {
    expect(monthName(0, 'en')).toBe('January');
    expect(monthName(0, 'ar')).toBe('يناير');
  });

  it('returns an empty string for invalid indexes', () => {
    expect(monthName(99, 'en')).toBe('');
  });
});

describe('cloud translations', () => {
  const keys = [
    'set.cloud.title',
    'set.cloud.desc',
    'set.cloud.workspace',
    'set.cloud.workspaceName',
    'set.cloud.retry',
    'set.cloud.status.connecting',
    'set.cloud.status.connected',
    'set.cloud.status.error',
    'set.cloud.sharedWarning',
    'set.cloud.keyWarning',
    'set.cloud.banner.error',
    'set.cloud.gate.title',
    'set.cloud.gate.loading',
    'set.cloud.gate.error',
    'set.cloud.err.notConfigured',
    'set.cloud.err.configurationNotFound',
    'set.cloud.err.unauthorizedDomain',
    'set.cloud.err.permission',
    'set.cloud.err.offline',
  ];

  it('provides cloud copy in both languages', () => {
    for (const key of keys) {
      expect(translate('en', key)).not.toBe(key);
      expect(translate('ar', key)).not.toBe(key);
    }
  });

  it('interpolates the last synced date and time', () => {
    const params = { date: '2 Jan 2026', time: '10:30' };
    expect(translate('en', 'set.cloud.lastSynced', params)).toContain('2 Jan 2026');
    expect(translate('en', 'set.cloud.lastSynced', params)).toContain('10:30');
    expect(translate('ar', 'set.cloud.lastSynced', params)).toContain('2 Jan 2026');
  });
});

describe('progressText', () => {
  it('translates known status labels', () => {
    setI18nLanguage('ar');
    expect(progressText('En Route')).toBe('في الطريق');
    setI18nLanguage('en');
    expect(progressText('En Route')).toBe('En Route');
  });

  it('passes through unknown labels', () => {
    expect(progressText('Galley prep')).toBe('Galley prep');
  });
});
