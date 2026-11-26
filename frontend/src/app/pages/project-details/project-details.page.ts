import {
  Component,
  inject,
  OnInit,
  signal,
  AfterViewInit,
  ElementRef,
  OnDestroy,
  HostListener,
  DestroyRef,
  ViewChild,
  computed,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { Project } from '../../core/portfolio/portfolio.models';
import { ThemeService } from '../../core/theme/theme.service';
import { projectImageSize } from '../../core/portfolio/project-image-sizes';
import { isLogoCover } from '../../core/portfolio/project-media';
import { TranslationService } from '../../core/translation/translation.service';
import { TranslationSet } from '../../core/translation/translation.models';
import { BrandComponent } from '../../shared/brand/brand.component';
import { MotionService } from '../../core/motion/motion.service';
import { KineticTitleDirective } from '../../shared/motion/kinetic-title.directive';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [RouterLink, BrandComponent, KineticTitleDirective],
  templateUrl: './project-details.page.html',
  styleUrl: './project-details.page.css',
})
export class ProjectDetailsPage implements OnInit, AfterViewInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private portfolio = inject(PortfolioService);
  private theme = inject(ThemeService);
  private titleService = inject(Title);
  private host = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly translation = inject(TranslationService);
  private readonly motion = inject(MotionService);
  private releaseGalleryScroll?: () => void;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  @ViewChild('lightbox') private lightbox?: ElementRef<HTMLDialogElement>;
  private previousOverflow = '';
  private galleryTrigger: HTMLElement | null = null;

  private animationTimer: ReturnType<typeof setTimeout> | null = null;
  private revealObserver: IntersectionObserver | null = null;

  protected project = signal<Project | null>(null);
  protected isLoading = signal(true);
  protected darkMode = this.theme.darkMode;
  protected selectedImage = signal<string | null>(null);
  protected readonly imageSize = projectImageSize;
  protected readonly isLogoCover = isLogoCover;
  protected readonly imageIndex = computed(
    () => this.project()?.screenshots?.indexOf(this.selectedImage() ?? '') ?? -1,
  );

  protected t(key: keyof TranslationSet): string {
    return this.translation.t(key);
  }
  protected content(value: string | null | undefined): string {
    return this.translation.content(value);
  }
  protected projectType(type: Project['type']): string {
    return this.translation.projectType(type);
  }
  protected toggleTheme(): void {
    this.theme.toggleTheme();
  }

  openLightbox(image: string): void {
    if (this.lightbox?.nativeElement.open) return;
    this.galleryTrigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.previousOverflow = document.body.style.overflow;
    this.selectedImage.set(image);
    this.releaseGalleryScroll = this.motion.lockScroll();
    document.body.style.overflow = 'hidden';
    this.lightbox?.nativeElement.showModal();
  }

  closeLightbox(): void {
    this.lightbox?.nativeElement.close();
  }

  protected onLightboxClosed(): void {
    this.selectedImage.set(null);
    document.body.style.overflow = this.previousOverflow;
    this.releaseGalleryScroll?.();
    this.releaseGalleryScroll = undefined;
    if (this.galleryTrigger?.isConnected) this.galleryTrigger.focus();
    this.galleryTrigger = null;
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === this.lightbox?.nativeElement) this.closeLightbox();
  }

  protected changeImage(direction: number): void {
    const images = this.project()?.screenshots ?? [];
    if (images.length)
      this.selectedImage.set(
        images[(this.imageIndex() + direction + images.length) % images.length],
      );
  }

  @HostListener('window:keydown', ['$event'])
  onGalleryKey(event: KeyboardEvent): void {
    if (!this.lightbox?.nativeElement.open) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.changeImage(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  ngOnInit(): void {
    this.titleService.setTitle(`${this.t('loading')} | Omar Idriss`);
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      this.portfolio
        .getProject(slug)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (found) => {
            this.project.set(found || null);
            this.isLoading.set(false);
            // Titre dynamique par projet
            if (found) {
              this.titleService.setTitle(`${found.title} — Omar Idriss | Portfolio`);
            } else {
              this.titleService.setTitle(`${this.t('projectMissing')} | Omar Idriss`);
            }
            this.animationTimer = setTimeout(() => {
              this.animationTimer = null;
              this.setupAnimations();
            }, 100);
          },
          error: () => {
            this.isLoading.set(false);
            this.titleService.setTitle(`${this.t('projectMissing')} | Omar Idriss`);
          },
        });
    } else {
      this.isLoading.set(false);
    }
  }

  ngAfterViewInit(): void {
    if (!this.isLoading() && this.project()) {
      this.setupAnimations();
    }
  }

  ngOnDestroy(): void {
    if (this.animationTimer !== null) clearTimeout(this.animationTimer);
    this.revealObserver?.disconnect();
    this.releaseGalleryScroll?.();
    if (this.selectedImage()) document.body.style.overflow = this.previousOverflow;
  }

  private setupAnimations(): void {
    if (this.reducedMotion.matches) return;
    this.revealObserver?.disconnect();

    // Staggered intersection observer for screenshots
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.1 },
    );
    this.revealObserver = observer;

    const screenshots = this.host.nativeElement.querySelectorAll('.screenshot-wrapper');
    screenshots.forEach((el: HTMLElement, idx: number) => {
      el.style.setProperty('--i', String(idx));
      observer.observe(el);
    });

    // Reveal for sections
    const sections = this.host.nativeElement.querySelectorAll('.info-section, .info-card');
    sections.forEach((el: HTMLElement) => observer.observe(el));
  }

  getTechnologies(): string[] {
    const proj = this.project();
    if (!proj || !proj.technologies) return [];

    if (Array.isArray(proj.technologies)) {
      return proj.technologies;
    }

    if (typeof proj.technologies === 'string') {
      try {
        const parsed = JSON.parse(proj.technologies);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return proj.technologies
          .split(',')
          .map((tech) => tech.trim())
          .filter(Boolean);
      }
    }

    return [];
  }
}
