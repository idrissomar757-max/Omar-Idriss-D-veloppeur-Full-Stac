import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { MotionService } from '../../core/motion/motion.service';
import { FALLBACK_PROJECTS } from '../../core/portfolio/portfolio.mock';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { HomePage } from './home.page';

describe('Contact form without a hosted API', () => {
  const sendMessage = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    sendMessage.mockReset();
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
          useValue: { enabled: signal(false), reducedMotion: signal(true), refresh() {} },
        },
        {
          provide: PortfolioService,
          useValue: {
            canSendMessages: false,
            sendMessage,
            getPublicPortfolio: () =>
              of({
                profiles: [],
                skills: [],
                projects: [],
                testimonials: [],
                experiences: [],
                services: [],
              }),
          },
        },
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('opens a prefilled email instead of reporting a failure', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    const page: HTMLElement = fixture.nativeElement;
    const type = (name: string, value: string) => {
      const field = page.querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    type('name', 'Ada');
    type('email', 'ada@example.com');
    type('subject', 'Projet web');
    type('message', 'Bonjour, voici mon projet.');

    page.querySelector('.contact-form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(open).toHaveBeenCalledTimes(1);
    expect(String(open.mock.calls[0][0])).toContain(
      'mailto:idrissomar757@gmail.com?subject=Projet%20web',
    );
    expect(sendMessage).not.toHaveBeenCalled();
    const status = page.querySelector('.form-status')!;
    expect(status.textContent).toContain('Votre messagerie');
    expect(status.querySelector('a')?.getAttribute('href')).toContain('mailto:');
  }, 20_000);

  it('does not open anything while the form is invalid', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement)
      .querySelector('.contact-form')!
      .dispatchEvent(new Event('submit'));

    expect(open).not.toHaveBeenCalled();
  }, 20_000);
});

describe('Project links', () => {
  it('does not link to the MatchUp repository, which is not publicly available', () => {
    const matchup = FALLBACK_PROJECTS.find((project) => project.slug === 'matchup');

    expect(matchup?.github_url).toBeFalsy();
  });
});
