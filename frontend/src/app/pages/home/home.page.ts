import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  OnDestroy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { finalize } from 'rxjs';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { TranslationService } from '../../core/translation/translation.service';
import { ThemeService } from '../../core/theme/theme.service';
import { TranslationSet } from '../../core/translation/translation.models';
import {
  Experience,
  Profile,
  Project,
  ServiceItem,
  Skill,
  Testimonial,
} from '../../core/portfolio/portfolio.models';
import { FALLBACK_PROJECTS } from '../../core/portfolio/portfolio.mock';
import { BrandComponent } from '../../shared/brand/brand.component';
import { CvDownloadComponent } from '../../shared/cv-download/cv-download.component';
import { isLogoCover } from '../../core/portfolio/project-media';
import { MotionService } from '../../core/motion/motion.service';
import { KineticTitleDirective } from '../../shared/motion/kinetic-title.directive';
import { LiquidImageDirective } from '../../shared/motion/liquid-image.directive';
import { RadarRevealDirective } from '../../shared/motion/radar-reveal.directive';
import { ExperienceJourneyComponent } from '../../shared/experience-journey/experience-journey.component';
import { ServiceRevealDirective } from '../../shared/motion/service-reveal.directive';
import { PortfolioAtmosphereComponent } from '../../shared/motion/portfolio-atmosphere.component';
import { ScrollSceneDirective } from '../../shared/motion/scroll-scene.directive';

type ContactStatus = 'idle' | 'sending' | 'sent' | 'email' | 'fallback' | 'error';

@Component({
  selector: 'app-home-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BrandComponent,
    CvDownloadComponent,
    KineticTitleDirective,
    LiquidImageDirective,
    RadarRevealDirective,
    ExperienceJourneyComponent,
    ServiceRevealDirective,
    PortfolioAtmosphereComponent,
    ScrollSceneDirective,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
})
export class HomePage implements AfterViewInit, OnDestroy {
  private readonly portfolio = inject(PortfolioService);
  private readonly translation = inject(TranslationService);
  private readonly theme = inject(ThemeService);
  private readonly motion = inject(MotionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject(ElementRef);
  private typingTimeout: ReturnType<typeof setTimeout> | undefined;
  private serviceSubject?: string;
  protected readonly menuOpen = signal(false);
  protected readonly activeSection = signal('top');
  protected readonly motionEnabled = this.motion.enabled;
  protected readonly motionReduced = computed(
    () => this.motion.reducedMotion() && !this.motion.enabled(),
  );
  private readonly animationEvents = new AbortController();

  protected readonly isLoading = signal(true);
  protected readonly currentLanguage = computed(() => this.translation.lang());
  protected readonly darkMode = this.theme.darkMode;
  protected readonly isLogoCover = isLogoCover;

  private readonly fallbackSkillGroups = [
    {
      id: 1,
      title: 'Frontend',
      number: '01',
      description:
        'Building modern, interactive, and responsive user interfaces with a focus on speed, clean layout systems, and animations.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"></path><circle cx="8.5" cy="10.5" r="1.5" fill="currentColor"></circle><circle cx="10.5" cy="6.5" r="1.5" fill="currentColor"></circle><circle cx="14.5" cy="6.5" r="1.5" fill="currentColor"></circle><circle cx="17.5" cy="11.5" r="1.5" fill="currentColor"></circle></svg>',
      tags: ['React', 'Next.js', 'Tailwind CSS', 'HTML/CSS', 'JavaScript'],
    },
    {
      id: 2,
      title: 'Backend & Architecture',
      number: '02',
      description:
        'Designing modular application logic, RESTful controllers, clean code architecture (MVC), and scalable server-side systems.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>',
      tags: ['Node.js / Express', 'ASP.NET Core MVC', 'Spring Boot', 'Clean Code Principles'],
    },
    {
      id: 3,
      title: 'Databases',
      number: '03',
      description:
        'Modeling structured schemas, optimizing queries, and managing relational databases and scalable backend services.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>',
      tags: ['Supabase', 'SQL Server', 'MySQL', 'SQLite', 'Oracle'],
    },
    {
      id: 4,
      title: 'Auth & Security',
      number: '04',
      description:
        'Implementing authentication flows, encryption standards, and exploring cybersecurity concepts through hands-on labs.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
      tags: ['JWT', 'SHA-256', 'TryHackMe (OWASP, Cryptography, Malware, XDR)'],
    },
    {
      id: 5,
      title: 'DevOps & Tooling',
      number: '05',
      description:
        'Configuring CI/CD pipelines, version control systems, cloud hosting, and robust development environments.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>',
      tags: ['Git / GitHub Actions', 'Vercel / Cloud Deployment', 'Agile / Scrum', 'Angular'],
    },
    {
      id: 6,
      title: 'Soft Skills',
      number: '06',
      description:
        'Leading cross-functional teams, communicating across cultures, and driving entrepreneurial initiatives from concept to execution.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
      tags: [
        'Project Leadership (Chef de projet, 4-person team)',
        'Screenplay Writing & Acting',
        'Multilingual — 5 languages',
        'Entrepreneurial Mindset',
      ],
    },
  ];

  private readonly fallbackExperiences: Experience[] = [
    {
      id: 2,
      type: 'JOB',
      title: 'Stagiaire PFA',
      company: 'EDS',
      location: 'Sfax',
      logo: 'assets/eds-logo.png',
      start_date: '2026-06-22',
      end_date: '2026-07-22',
      description:
        "Stage de Projet de Fin d'Année (PFA). Développement et intégration de solutions logicielles. ✅ Certifié — validation officielle du stage.",
    },

    {
      id: 3,
      type: 'EDUCATION',
      title: 'Baccalauréat en Sciences Économiques et Gestion',
      company: "Ministère de l'Éducation",
      location: 'Tunisie',
      start_date: '2023-09-01',
      end_date: '2024-06-01',
      description: 'Obtention du baccalauréat tunisien en section Sciences Économiques et Gestion.',
    },
  ];

  protected readonly fallbackCertifications = [
    {
      id: 1,
      name: 'Certification Français',
      issuer: 'Certification',
      date: '2024 - 2025',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/',
    },
    {
      id: 2,
      name: 'Premiers pas avec Cisco Packet Tracer',
      issuer: 'Cisco Networking Academy',
      date: '2026-06',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/',
    },
    {
      id: 3,
      name: "Introduction à l'IA moderne",
      issuer: 'Cisco Networking Academy',
      date: '2026-06',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/',
    },
    {
      id: 4,
      name: 'JavaScript Essentials 1',
      issuer: 'Cisco Networking Academy',
      date: '2026-08',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/',
    },
    {
      id: 5,
      name: 'Python Essentials 1',
      issuer: 'Cisco Networking Academy',
      date: '2026-07',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/',
    },
    {
      id: 6,
      name: 'Introduction to Cybersecurity',
      issuer: 'Cisco Networking Academy',
      date: '2026-06',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/',
    },
  ];

  private readonly fallbackProjects: Project[] = FALLBACK_PROJECTS;

  private readonly fallbackServices: ServiceItem[] = [
    {
      id: 1,
      title: 'Site vitrine premium',
      slug: 'site-vitrine-premium',
      description:
        'Une presence web rapide, responsive et soignee pour presenter une marque ou un profil.',
      price_range: 'A partir de 800 EUR',
      is_active: true,
      sort_order: 1,
    },
    {
      id: 2,
      title: 'Application web',
      slug: 'application-web',
      description:
        'Interfaces connectees a une API, avec authentification et parcours utilisateur clairs.',
      price_range: 'Sur devis',
      is_active: true,
      sort_order: 2,
    },
    {
      id: 3,
      title: 'Refonte UI',
      slug: 'refonte-ui',
      description:
        'Amelioration visuelle et ergonomique d’une page, d’un dashboard ou d’un produit existant.',
      price_range: 'A partir de 500 EUR',
      is_active: true,
      sort_order: 3,
    },
  ];

  private readonly fallbackTestimonials: Testimonial[] = [];

  protected readonly profile = signal<Profile | null>(null);
  protected readonly skillGroups = signal(this.fallbackSkillGroups);
  protected readonly experiences = signal<Experience[]>(this.fallbackExperiences);
  protected readonly projects = signal<Project[]>(this.fallbackProjects);
  protected readonly services = signal<ServiceItem[]>(this.fallbackServices);
  protected readonly testimonials = signal<Testimonial[]>(this.fallbackTestimonials);
  protected readonly contactStatus = signal<ContactStatus>('idle');
  protected readonly currentRole = signal<string>('');
  protected readonly scrollProgress = signal<number>(0);
  protected readonly roles = computed(() => [
    this.t('fullStackRole'),
    this.t('designerRole'),
    this.t('engineerRole'),
  ]);

  // ── Skill Filtering (Removed for new grid) ───────────────────────

  protected readonly visibleProjects = computed(() =>
    this.projects()
      .filter((project) => project.is_published !== false)
      .sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
      .slice(0, 5),
  );
  protected readonly visibleServices = computed(() =>
    this.services()
      .filter((service) => service.is_active !== false)
      .slice(0, 3),
  );
  protected readonly visibleTestimonials = computed(() =>
    this.testimonials()
      .filter((testimonial) => testimonial.is_published !== false)
      .slice(0, 2),
  );

  protected readonly certifications = signal(this.fallbackCertifications);

  protected readonly contactForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    subject: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
    message: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12)],
    }),
  });

  constructor() {
    const title = inject(Title);
    effect(() => title.setTitle(`Omar Idriss — ${this.t('fullStackRole')}`));
    effect(() => {
      this.motion.enabled();
      this.restartTyping();
    });
    this.portfolio
      .getPublicPortfolio()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe((data) => {
        this.profile.set(data.profiles[0] ?? null);

        // Merge backend experiences with fallback experiences so they both appear
        const mergedExperiences = [...(data.experiences || []), ...this.fallbackExperiences];
        this.experiences.set(this.dedupeExperiences(this.sortExperiences(mergedExperiences)));
        this.projects.set(
          this.withFallback(this.sortByOrder(data.projects), this.fallbackProjects),
        );
        this.services.set(
          this.withFallback(this.sortByOrder(data.services), this.fallbackServices),
        );
        this.testimonials.set(this.withFallback(data.testimonials, this.fallbackTestimonials));
      });
  }

  protected t(key: keyof TranslationSet): string {
    return this.translation.t(key);
  }

  protected content(value: string | null | undefined): string {
    return this.translation.content(value);
  }

  protected projectType(type: Project['type']): string {
    return this.translation.projectType(type);
  }

  protected certificationDate(value: string): string {
    if (!/^\d{4}-\d{2}$/.test(value)) return value;
    return new Date(`${value}-01T12:00:00Z`).toLocaleDateString(this.currentLanguage(), {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  protected setLanguage(lang: 'fr' | 'en' | 'ar' | 'de'): void {
    const subject = this.contactForm.controls.subject;
    const selectedSubject =
      this.serviceSubject && subject.value === this.content(this.serviceSubject);
    this.translation.setLanguage(lang);
    if (selectedSubject) subject.setValue(this.content(this.serviceSubject));
  }

  protected toggleTheme(): void {
    this.theme.toggleTheme();
  }

  ngOnDestroy(): void {
    if (this.typingTimeout) clearTimeout(this.typingTimeout);
    this.animationEvents.abort();
  }

  ngAfterViewInit(): void {
    const eventOptions = { signal: this.animationEvents.signal, passive: true };
    const updateProgress = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      this.scrollProgress.set(
        height > 0 ? Math.max(0, Math.min(100, (window.scrollY / height) * 100)) : 0,
      );
    };
    window.addEventListener('scroll', updateProgress, eventOptions);
    window.addEventListener('resize', updateProgress, eventOptions);
    if (typeof ResizeObserver !== 'undefined') {
      const sizeObserver = new ResizeObserver(updateProgress);
      sizeObserver.observe(this.host.nativeElement);
      this.destroyRef.onDestroy(() => sizeObserver.disconnect());
    }
    updateProgress();

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.activeSection.set(entry.target.id);
        }
      },
      { rootMargin: '-20% 0px -60% 0px' },
    );
    this.host.nativeElement
      .querySelectorAll('#top, #about, #services, #projects, #skills, #experience, #contact')
      .forEach((section: Element) => sectionObserver.observe(section));
    this.destroyRef.onDestroy(() => sectionObserver.disconnect());
  }

  protected closeMenu(restoreFocus = false): void {
    this.menuOpen.set(false);
    if (restoreFocus) this.host.nativeElement.querySelector('.menu-toggle')?.focus();
  }

  private restartTyping(): void {
    clearTimeout(this.typingTimeout);
    if (!this.motion.enabled()) {
      this.currentRole.set(this.roles()[0]);
      return;
    }
    this.startTypingEffect();
  }

  private startTypingEffect(): void {
    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    const type = () => {
      const currentFullRole = this.roles()[roleIndex];

      if (isDeleting) {
        this.currentRole.set(currentFullRole.substring(0, charIndex - 1));
        charIndex--;
      } else {
        this.currentRole.set(currentFullRole.substring(0, charIndex + 1));
        charIndex++;
      }

      let typeSpeed = isDeleting ? 40 : 100;

      if (!isDeleting && charIndex === currentFullRole.length) {
        typeSpeed = 2000;
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        roleIndex = (roleIndex + 1) % this.roles().length;
        typeSpeed = 500;
      }

      this.typingTimeout = setTimeout(type, typeSpeed);
    };

    type();
  }

  protected selectService(service: ServiceItem): void {
    const subject = this.contactForm.controls.subject;
    if (!subject.value?.trim() || subject.value === this.content(this.serviceSubject)) {
      subject.setValue(this.content(service.title));
      this.serviceSubject = service.title;
    }
  }

  protected submitContact(): void {
    if (this.contactStatus() === 'sending') return;
    this.contactStatus.set('idle');

    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      this.host.nativeElement
        .querySelector('.contact-form input.ng-invalid, .contact-form textarea.ng-invalid')
        ?.focus();
      return;
    }

    if (!this.portfolio.canSendMessages) {
      this.contactStatus.set('email');
      window.open(this.mailtoHref, '_self');
      return;
    }

    this.contactStatus.set('sending');
    const payload = { ...this.contactForm.getRawValue(), source: 'CONTACT' as const };

    this.portfolio
      .sendMessage(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.contactStatus.update((status) => (status === 'sending' ? 'idle' : status)),
        ),
      )
      .subscribe({
        next: () => {
          this.contactStatus.set('sent');
          this.contactForm.reset();
        },
        error: () => this.contactStatus.set('fallback'),
      });
  }

  protected fieldError(field: keyof HomePage['contactForm']['controls']): string {
    const control = this.contactForm.controls[field];

    if (!control.touched || control.valid) {
      return '';
    }

    if (control.hasError('required')) {
      return this.t('requiredField');
    }

    if (control.hasError('email')) {
      return this.t('invalidEmail');
    }

    if (control.hasError('minlength')) {
      return this.t('shortContent');
    }

    return this.t('invalidValue');
  }

  protected scrollToTop(): void {
    this.motion.scrollTo(0);
  }

  protected getTechnologies(project: Project): string[] {
    if (Array.isArray(project.technologies)) {
      return project.technologies;
    }

    if (typeof project.technologies === 'string') {
      try {
        const parsed = JSON.parse(project.technologies);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return project.technologies
          .split(',')
          .map((tech) => tech.trim())
          .filter(Boolean);
      }
    }

    return [];
  }

  protected get mailtoHref(): string {
    const { name, email, subject, message } = this.contactForm.getRawValue();
    const body = [`${this.t('name')}: ${name}`, `${this.t('email')}: ${email}`, '', message].join(
      '\n',
    );
    return `mailto:idrissomar757@gmail.com?subject=${encodeURIComponent(subject || this.t('portfolioContact'))}&body=${encodeURIComponent(body)}`;
  }

  private withFallback<T>(items: T[], fallback: T[]): T[] {
    return items.length > 0 ? items : fallback;
  }

  private dedupeSkills(items: Skill[]): Skill[] {
    const seen = new Set<string>();
    return items.filter((skill) => {
      const key = skill.name.toLowerCase();
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  private dedupeExperiences(items: Experience[]): Experience[] {
    const seen = new Set<string>();
    return items.filter((experience) => {
      const key = [
        experience.title.toLowerCase(),
        experience.company.toLowerCase(),
        experience.start_date,
      ].join('|');
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  private sortByOrder<T extends { sort_order?: number; id: number }>(items: T[]): T[] {
    return [...items].sort((a, b) => (a.sort_order ?? a.id) - (b.sort_order ?? b.id));
  }

  private sortExperiences(items: Experience[]): Experience[] {
    return [...items].sort((a, b) => Date.parse(b.start_date) - Date.parse(a.start_date));
  }

  private formatYear(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : String(date.getFullYear());
  }

  private formatMonthYear(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
  }
}
