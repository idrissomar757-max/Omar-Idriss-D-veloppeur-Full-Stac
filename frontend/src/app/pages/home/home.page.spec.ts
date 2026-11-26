import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { HomePage } from './home.page';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { MotionService } from '../../core/motion/motion.service';
import { TranslationService } from '../../core/translation/translation.service';

describe('Portfolio language switching', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        {
          provide: MotionService,
          useValue: {
            enabled: signal(false),
            reducedMotion: signal(true),
            refresh() {},
          },
        },
        {
          provide: PortfolioService,
          useValue: {
            getPublicPortfolio: () =>
              of({
                profiles: [{ id: 1, user_id: 1, bio: 'Développeur Full-Stack Passionné' }],
                skills: [],
                projects: [],
                testimonials: [],
                experiences: [
                  {
                    id: 1,
                    type: 'JOB',
                    title: 'Full-Stack Developer',
                    company: 'North American',
                    start_date: '2024-01-01',
                    description: 'Genie Logiciel Et System D information',
                  },
                ],
                services: [
                  {
                    id: 1,
                    slug: 'dev-web',
                    title: 'Développement Web Sur-mesure',
                    description: 'Création de sites vitrines et applications web performantes.',
                    price_range: '1500€ - 5000€',
                    is_active: true,
                  },
                ],
              }),
          },
        },
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  });

  it('updates every section, API content and animated roles when the visitor changes language', async () => {
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const text = (selector: string) => page.querySelector(selector)?.textContent ?? '';
    const select = async (language: string) => {
      page.querySelector<HTMLButtonElement>(`.lang-switch button[lang="${language}"]`)!.click();
      await fixture.whenStable();
    };

    await select('en');
    expect(text('.intro')).toContain('Passionate full-stack developer');
    expect(text('.typing-role')).toBe('Full-Stack Developer');
    expect(text('#about')).toContain('Arabic, French, English');
    expect(text('#services')).toContain('Custom web development');
    expect(text('#skills')).toContain('Building modern, interactive');
    expect(text('#experience')).toContain('Year-end project intern');
    expect(text('#certifications-title')).toBe('Certifications.');
    expect(text('.cert-link')).toBe('View on LinkedIn');
    expect(text('#projects')).toContain('Car rental web application');

    await select('de');
    expect(text('.typing-role')).toBe('Full-Stack-Entwickler');
    expect(text('#skills')).toContain('Datenbanken');
    expect(text('#certifications-title')).toBe('Zertifizierungen.');

    await select('ar');
    expect(text('.typing-role')).toBe('مطور ويب متكامل');
    expect(text('#about')).toContain('العربية، الفرنسية، الإنجليزية');
    expect(text('#certifications-title')).toBe('الشهادات.');
    expect(document.documentElement.dir).toBe('rtl');

    await select('fr');
    expect(text('.typing-role')).toBe('Développeur Full-Stack');
    expect(text('#skills')).toContain('Bases de données');
    expect(document.documentElement.dir).toBe('ltr');
    expect(TestBed.inject(TranslationService).lang()).toBe('fr');
  }, 20_000);
});
