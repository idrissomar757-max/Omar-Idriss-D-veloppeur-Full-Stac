import { Component, inject, OnInit, signal, AfterViewInit, ElementRef, OnDestroy, HostListener } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { Project } from '../../core/portfolio/portfolio.models';
import { ThemeService } from '../../core/theme/theme.service';

@Component({
  selector: 'app-project-details',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './project-details.page.html',
  styleUrl: './project-details.page.css'
})
export class ProjectDetailsPage implements OnInit, AfterViewInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private portfolio = inject(PortfolioService);
  private theme = inject(ThemeService);
  private titleService = inject(Title);
  private host = inject(ElementRef);

  private scrollListener: (() => void) | null = null;

  protected project = signal<Project | null>(null);
  protected isLoading = signal(true);
  protected darkMode = this.theme.darkMode;
  protected selectedImage = signal<string | null>(null);

  openLightbox(image: string): void {
    this.selectedImage.set(image);
    document.body.style.overflow = 'hidden';
  }

  closeLightbox(): void {
    this.selectedImage.set(null);
    document.body.style.overflow = '';
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.selectedImage()) {
      this.closeLightbox();
    }
  }

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      this.portfolio.getPublicPortfolio().subscribe({
        next: (data) => {
          const found = data.projects.find(p => p.slug === slug);
          this.project.set(found || null);
          this.isLoading.set(false);
          // Titre dynamique par projet
          if (found) {
            this.titleService.setTitle(`${found.title} — Omar Idriss | Portfolio`);
          }
          window.scrollTo(0, 0);
          setTimeout(() => this.setupAnimations(), 100);
        },
        error: () => {
          this.isLoading.set(false);
        }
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
    if (this.scrollListener) {
      window.removeEventListener('scroll', this.scrollListener);
    }
    document.body.style.overflow = '';
  }

  private setupAnimations(): void {
    // Parallax on cover image
    const coverImage = this.host.nativeElement.querySelector('.cover-image-container img');
    if (coverImage) {
      this.scrollListener = () => {
        const scrolled = window.scrollY;
        coverImage.style.transform = `translateY(${scrolled * 0.3}px) scale(1.05)`;
      };
      window.addEventListener('scroll', this.scrollListener);
    }

    // Staggered intersection observer for screenshots
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.1 }
    );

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
        return proj.technologies.split(',').map((tech) => tech.trim()).filter(Boolean);
      }
    }

    return [];
  }
}
