import { TestBed } from '@angular/core/testing';
import { environment as production } from '../../../environments/environment.prod';
import { BrandComponent } from '../../shared/brand/brand.component';
import { CvDownloadComponent } from '../../shared/cv-download/cv-download.component';
import { FALLBACK_PROJECTS } from './portfolio.mock';
import { projectImageSize } from './project-image-sizes';
import { isLogoCover } from './project-media';

// GitHub Pages serves the site from a sub-folder: a leading "/" would skip <base href>.
describe('Assets resolve under a sub-folder deployment', () => {
  const paths = FALLBACK_PROJECTS.flatMap((project) => [
    project.cover_image!,
    ...(project.screenshots ?? []),
  ]);

  it('uses relative paths for every bundled project image', () => {
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.filter((path) => !path.startsWith('assets/'))).toEqual([]);
  });

  it('still knows the dimensions and logo covers of those relative paths', () => {
    expect(paths.filter((path) => !projectImageSize(path))).toEqual([]);
    expect(isLogoCover('assets/projects/clubify-main.png')).toBe(true);
    expect(isLogoCover('assets/projects/clubify-screenshot-1.png')).toBe(false);
  });

  it('links the CV and its monogram relatively', async () => {
    const fixture = TestBed.createComponent(CvDownloadComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('a')?.getAttribute('href')).toBe('assets/cv/omar_idriss_cv.pdf');
    expect(element.querySelector('img')?.getAttribute('src')).toBe('assets/brand/monogram-512.png');
  });

  it('loads the brand symbol relatively', async () => {
    const fixture = TestBed.createComponent(BrandComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('img')?.getAttribute('src')).toBe('assets/brand/monogram-512.png');
  });
});

describe('Production configuration', () => {
  it('points to a real HTTPS API, or to none at all', () => {
    expect(production.apiUrl).not.toContain('TON-DOMAINE');
    expect(production.apiUrl === '' || production.apiUrl.startsWith('https://')).toBe(true);
  });
});
