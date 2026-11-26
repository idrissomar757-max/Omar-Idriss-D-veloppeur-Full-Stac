import { TestBed } from '@angular/core/testing';
import { provideRouter, ActivatedRoute } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ProjectDetailsPage } from './project-details.page';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { FALLBACK_PROJECTS } from '../../core/portfolio/portfolio.mock';
import { TranslationService } from '../../core/translation/translation.service';
import { MotionService } from '../../core/motion/motion.service';

describe('Project case study translations', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    TestBed.configureTestingModule({
      imports: [ProjectDetailsPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: new Map([['slug', 'drivana']]) } },
        },
        {
          provide: PortfolioService,
          useValue: {
            getProject: () => of(FALLBACK_PROJECTS.find((project) => project.slug === 'drivana')),
          },
        },
        { provide: MotionService, useValue: { enabled: signal(false) } },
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

  it('translates the description, problem, solution, features and impact without changing media or links', async () => {
    const translation = TestBed.inject(TranslationService);
    translation.setLanguage('en');
    const fixture = TestBed.createComponent(ProjectDetailsPage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector('.description')?.textContent).toContain('Car rental web application');
    expect(page.querySelector('.main-column')?.textContent).toContain(
      'Car rental agencies often lack',
    );
    expect(page.querySelector('.main-column')?.textContent).toContain(
      'A full-stack Angular, Laravel and MySQL application',
    );
    expect(page.querySelector('.features-list')?.textContent).toContain(
      'Vehicle catalogue with filters',
    );
    expect(page.querySelector('.impact-card')?.textContent).toContain(
      'Fully automated booking process',
    );
    expect(page.querySelector('.cover-image-container img')?.getAttribute('src')).toBe(
      'assets/projects/drivana-main.png',
    );

    translation.setLanguage('ar');
    await fixture.whenStable();
    expect(page.querySelector('.description')?.textContent).toContain(
      'تطبيق ويب متكامل لتأجير السيارات',
    );
    expect(page.querySelector('.impact-card')?.textContent).toContain('أتمتة كاملة لعملية الحجز');
    expect(page.querySelector('.badge')?.textContent).toBe('ويب');

    translation.setLanguage('de');
    await fixture.whenStable();
    expect(page.querySelector('.features-list')?.textContent).toContain('Fahrzeugkatalog');
  });
});
