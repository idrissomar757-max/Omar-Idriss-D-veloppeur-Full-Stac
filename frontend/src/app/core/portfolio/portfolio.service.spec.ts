import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PortfolioService } from './portfolio.service';
import { API_BASE_URL, API_URL } from '../api/api.config';

describe('PortfolioService project lookup', () => {
  let service: PortfolioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PortfolioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads a project with one request and preserves its local presentation details', () => {
    service.getProject('clubify').subscribe((project) => {
      expect(project?.description).toBe('Updated description');
      expect(project?.screenshots?.length).toBeGreaterThan(0);
      expect(project?.cover_image).toBe('assets/projects/clubify-main.png');
    });
    http.expectOne(`${API_BASE_URL}/projects/by-slug/clubify`).flush({
      id: 3,
      slug: 'clubify',
      title: 'Clubify',
      description: 'Updated description',
    });
    http.expectNone(`${API_BASE_URL}/profiles`);
    http.expectNone(`${API_BASE_URL}/skills`);
    http.expectNone(`${API_BASE_URL}/projects`);
  });

  it('keeps the existing offline fallback for a known project', () => {
    service.getProject('clubify').subscribe((project) => expect(project?.slug).toBe('clubify'));
    http
      .expectOne(`${API_BASE_URL}/projects/by-slug/clubify`)
      .flush({}, { status: 503, statusText: 'Unavailable' });
  });

  it('returns null for an unknown project', () => {
    service.getProject('unknown').subscribe((project) => expect(project).toBeNull());
    http
      .expectOne(`${API_BASE_URL}/projects/by-slug/unknown`)
      .flush({}, { status: 404, statusText: 'Not Found' });
  });

  it('makes root-relative asset paths from the API relative', () => {
    service.getProject('from-api').subscribe((project) => {
      expect(project?.cover_image).toBe('assets/projects/cafe-nord-main.png');
      expect(project?.screenshots).toEqual([
        'assets/projects/cafe-nord.jpg',
        'https://example.com/shot.png',
      ]);
    });
    http.expectOne(`${API_BASE_URL}/projects/by-slug/from-api`).flush({
      id: 9,
      slug: 'from-api',
      title: 'From API',
      cover_image: '/assets/projects/cafe-nord-main.png',
      screenshots: ['/assets/projects/cafe-nord.jpg', 'https://example.com/shot.png'],
    });
  });
});

describe('PortfolioService without a hosted API', () => {
  let service: PortfolioService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '' },
      ],
    });
    service = TestBed.inject(PortfolioService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('serves the bundled portfolio without sending any request', () => {
    let slugs: string[] = [];
    service
      .getPublicPortfolio()
      .subscribe((data) => (slugs = data.projects.map((project) => project.slug)));
    service.getProject('drivana').subscribe((project) => expect(project?.slug).toBe('drivana'));

    expect(slugs).toContain('drivana');
    http.expectNone(() => true);
  });

  it('fails a contact message locally so the page offers email instead', () => {
    let failed = false;
    service
      .sendMessage({
        name: 'Ada',
        email: 'ada@example.com',
        subject: 'Hi',
        message: 'Hello there',
        source: 'CONTACT',
      })
      .subscribe({ error: () => (failed = true) });

    expect(failed).toBe(true);
    http.expectNone(() => true);
  });
});
