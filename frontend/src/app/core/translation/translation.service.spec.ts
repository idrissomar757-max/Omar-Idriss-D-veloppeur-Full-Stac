import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TranslationService } from './translation.service';

describe('TranslationService language preference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  });

  it('restores the selected language and reading direction on reload', () => {
    const service = TestBed.inject(TranslationService);
    service.setLanguage('ar');
    TestBed.resetTestingModule();
    const restored = TestBed.inject(TranslationService);
    expect(restored.lang()).toBe('ar');
    expect(restored.t('contactMe')).toBe('تواصل معي');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('falls back to French for an invalid saved preference', () => {
    localStorage.setItem('portfolio-language', 'invalid');
    expect(TestBed.inject(TranslationService).lang()).toBe('fr');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('switches language when browser storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const service = TestBed.inject(TranslationService);
    service.setLanguage('de');
    expect(service.t('contactMe')).toBe('Kontaktiere mich');
    expect(document.documentElement.lang).toBe('de');
  });

  it('preserves custom API content and translates known legacy spellings', () => {
    const service = TestBed.inject(TranslationService);
    service.setLanguage('en');
    expect(service.content('  Genie Logiciel Et System D information  ')).toBe(
      'Software engineering and information systems',
    );
    expect(service.content('New description edited in the dashboard')).toBe(
      'New description edited in the dashboard',
    );
    expect(service.content(null)).toBe('');
  });
});
