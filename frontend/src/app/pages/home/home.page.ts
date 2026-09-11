import { AfterViewInit, Component, DestroyRef, ElementRef, computed, inject, signal, OnDestroy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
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

type ContactStatus = 'idle' | 'sending' | 'sent' | 'fallback' | 'error';

@Component({
  selector: 'app-home-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './home.page.html',
  styleUrl: './home.page.css',
})
export class HomePage implements AfterViewInit, OnDestroy {
  private readonly portfolio = inject(PortfolioService);
  private readonly translation = inject(TranslationService);
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject(ElementRef);
  private typingTimeout: any;

  protected readonly isLoading = signal(true);
  protected readonly currentLanguage = computed(() => this.translation.lang());
  protected readonly darkMode = this.theme.darkMode;

  private readonly fallbackSkillGroups = [
    {
      id: 1,
      title: 'Frontend',
      number: '01',
      description: 'Building modern, interactive, and responsive user interfaces with a focus on speed, clean layout systems, and animations.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"></path><circle cx="8.5" cy="10.5" r="1.5" fill="currentColor"></circle><circle cx="10.5" cy="6.5" r="1.5" fill="currentColor"></circle><circle cx="14.5" cy="6.5" r="1.5" fill="currentColor"></circle><circle cx="17.5" cy="11.5" r="1.5" fill="currentColor"></circle></svg>',
      tags: ['React', 'Next.js', 'Tailwind CSS', 'HTML/CSS', 'JavaScript']
    },
    {
      id: 2,
      title: 'Backend & Architecture',
      number: '02',
      description: 'Designing modular application logic, RESTful controllers, clean code architecture (MVC), and scalable server-side systems.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>',
      tags: ['Node.js / Express', 'ASP.NET Core MVC', 'Spring Boot', 'Clean Code Principles']
    },
    {
      id: 3,
      title: 'Databases',
      number: '03',
      description: 'Modeling structured schemas, optimizing queries, and managing relational databases and scalable backend services.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path></svg>',
      tags: ['Supabase', 'SQL Server', 'MySQL', 'SQLite', 'Oracle']
    },
    {
      id: 4,
      title: 'Auth & Security',
      number: '04',
      description: 'Implementing authentication flows, encryption standards, and exploring cybersecurity concepts through hands-on labs.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>',
      tags: ['JWT', 'SHA-256', 'TryHackMe (OWASP, Cryptography, Malware, XDR)']
    },
    {
      id: 5,
      title: 'DevOps & Tooling',
      number: '05',
      description: 'Configuring CI/CD pipelines, version control systems, cloud hosting, and robust development environments.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>',
      tags: ['Git / GitHub Actions', 'Vercel / Cloud Deployment', 'Agile / Scrum', 'Angular']
    },
    {
      id: 6,
      title: 'Soft Skills',
      number: '06',
      description: 'Leading cross-functional teams, communicating across cultures, and driving entrepreneurial initiatives from concept to execution.',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
      tags: ['Project Leadership (Chef de projet, 4-person team)', 'Screenplay Writing & Acting', 'Multilingual — 5 languages', 'Entrepreneurial Mindset']
    }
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
      description: 'Stage de Projet de Fin d\'Année (PFA). Développement et intégration de solutions logicielles. ✅ Certifié — validation officielle du stage.',
    },

    {
      id: 3,
      type: 'EDUCATION',
      title: 'Baccalauréat en Sciences Économiques et Gestion',
      company: 'Ministère de l\'Éducation',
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
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/'
    },
    {
      id: 2,
      name: 'Premiers pas avec Cisco Packet Tracer',
      issuer: 'Cisco Networking Academy',
      date: 'Juin 2026',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/'
    },
    {
      id: 3,
      name: 'Introduction à l\'IA moderne',
      issuer: 'Cisco Networking Academy',
      date: 'Juin 2026',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/'
    },
    {
      id: 4,
      name: 'JavaScript Essentials 1',
      issuer: 'Cisco Networking Academy',
      date: 'Août 2026',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/'
    },
    {
      id: 5,
      name: 'Python Essentials 1',
      issuer: 'Cisco Networking Academy',
      date: 'Juil 2026',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/'
    },
    {
      id: 6,
      name: 'Introduction to Cybersecurity',
      issuer: 'Cisco Networking Academy',
      date: 'Juin 2026',
      url: 'https://www.linkedin.com/in/omar-idriss-a76217365/'
    }
  ];

  private readonly fallbackProjects: Project[] = FALLBACK_PROJECTS;

  private readonly fallbackServices: ServiceItem[] = [
    {
      id: 1,
      title: 'Site vitrine premium',
      slug: 'site-vitrine-premium',
      description: 'Une presence web rapide, responsive et soignee pour presenter une marque ou un profil.',
      price_range: 'A partir de 800 EUR',
      is_active: true,
      sort_order: 1,
    },
    {
      id: 2,
      title: 'Application web',
      slug: 'application-web',
      description: 'Interfaces connectees a une API, avec authentification et parcours utilisateur clairs.',
      price_range: 'Sur devis',
      is_active: true,
      sort_order: 2,
    },
    {
      id: 3,
      title: 'Refonte UI',
      slug: 'refonte-ui',
      description: 'Amelioration visuelle et ergonomique d’une page, d’un dashboard ou d’un produit existant.',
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
  private readonly roles = ['Full-Stack Developer', 'UI/UX Designer', 'Software Engineer'];
  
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
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    subject: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
    message: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(12)] }),
  });

  constructor() {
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
        this.projects.set(this.withFallback(this.sortByOrder(data.projects), this.fallbackProjects));
        this.services.set(this.withFallback(this.sortByOrder(data.services), this.fallbackServices));
        this.testimonials.set(this.withFallback(data.testimonials, this.fallbackTestimonials));
      });
  }

  protected t(key: keyof TranslationSet): string {
    return this.translation.t(key);
  }

  protected setLanguage(lang: 'fr' | 'en' | 'ar' | 'de'): void {
    this.translation.setLanguage(lang);
  }

  protected toggleTheme(): void {
    this.theme.toggleTheme();
  }

  ngOnDestroy(): void {
    if (this.typingTimeout) clearTimeout(this.typingTimeout);
  }

  ngAfterViewInit(): void {
    // ── Scroll reveal with stagger ──────────────────────────────────
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.08 },
    );

    this.host.nativeElement
      .querySelectorAll('.reveal')
      .forEach((el: Element) => observer.observe(el));

    // ── Intersection Observer for circular skills ────────────────────
    const skillsObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('animate-skill');
          }
        });
      },
      { threshold: 0.3 }
    );
    this.host.nativeElement.querySelectorAll('.skills-grid article').forEach((el: Element) => {
      skillsObserver.observe(el);
    });

    this.initSkillCards();
    this.initCustomCursor();
    
    // ── 3D Tilt & Spotlight for Projects & Timeline ───────
    const staggerSelectors = [
      '.card-grid article',
      '.skills-grid article',
      '.timeline-list article',
      '.testimonial-grid blockquote',
    ];

    staggerSelectors.forEach((selector) => {
      this.host.nativeElement
        .querySelectorAll(selector)
        .forEach((el: HTMLElement, idx: number) => {
          // Only set if not already set by Angular [style.--i] binding
          if (!el.style.getPropertyValue('--i')) {
            el.style.setProperty('--i', String(idx));
          }
        });
    });

    // ── Parallax on hero visual (mouse move) ─────────────────────────
    const heroVisual: HTMLElement | null =
      this.host.nativeElement.querySelector('.hero-visual');
    const logoPanel: HTMLElement | null =
      this.host.nativeElement.querySelector('.logo-panel');
    const portraitFrame: HTMLElement | null =
      this.host.nativeElement.querySelector('.portrait-frame');

    if (heroVisual && logoPanel && portraitFrame) {
      const hero: HTMLElement | null =
        this.host.nativeElement.querySelector('.hero-section');

      hero?.addEventListener('mousemove', (e: MouseEvent) => {
        const rect = hero.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;  // -1 to 1
        const y = ((e.clientY - rect.top)  / rect.height - 0.5) * 2;

        logoPanel.style.transform =
          `perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 4}deg) translateZ(8px)`;
        portraitFrame.style.transform =
          `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 6}deg) scale(1.03)`;
      });

      hero?.addEventListener('mouseleave', () => {
        logoPanel.style.transform = '';
        portraitFrame.style.transform = '';
      });
    }

    // ── Custom Mouse Cursor ──────────────────────────────────────────
    const cursorDot = document.querySelector('.custom-cursor-dot') as HTMLElement;
    const cursorCircle = document.querySelector('.custom-cursor-circle') as HTMLElement;
    
    if (cursorDot && cursorCircle) {
      window.addEventListener('mousemove', (e) => {
        cursorDot.style.left = `${e.clientX}px`;
        cursorDot.style.top = `${e.clientY}px`;
        cursorCircle.style.left = `${e.clientX}px`;
        cursorCircle.style.top = `${e.clientY}px`;
      });
      
      const hoverElements = document.querySelectorAll('a, button, .project-card, .skill-category-card, .service-card');
      hoverElements.forEach(el => {
        el.addEventListener('mouseenter', () => cursorCircle.classList.add('hovered'));
        el.addEventListener('mouseleave', () => cursorCircle.classList.remove('hovered'));
      });
    }

    // ── Scroll Reveal Animation ──────────────────────────────────────
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    }, { threshold: 0.1 });

    const revealElements = document.querySelectorAll('.reveal, .service-card, .project-card, .skill-category-card');
    revealElements.forEach((el) => {
      el.classList.add('reveal'); // Ensure class is present for CSS
      revealObserver.observe(el);
    });

    // ── Hero Parallax Effect ─────────────────────────────────────────
    const heroParallaxContainer = document.querySelector('.hero-visual') as HTMLElement;
    if (heroParallaxContainer) {
      window.addEventListener('mousemove', (e) => {
        const x = (window.innerWidth - e.pageX * 2) / 90;
        const y = (window.innerHeight - e.pageY * 2) / 90;
        heroParallaxContainer.style.transform = `translateX(${x}px) translateY(${y}px)`;
      });
    }

    // ── 3D Tilt Effect on Project Cards ──────────────────────────────
    const tiltElements = this.host.nativeElement.querySelectorAll('.project-card');
    tiltElements.forEach((el: HTMLElement) => {
      el.addEventListener('mousemove', (e: MouseEvent) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -5;
        const rotateY = ((x - centerX) / centerX) * 5;
        
        el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        el.style.transition = 'transform 0.1s ease';
      });

      el.addEventListener('mouseleave', () => {
        el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
        el.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
      });
    });

    // ── Spotlight Effect on Grids ────────────────────────────────────
    const grids = this.host.nativeElement.querySelectorAll('.card-grid, .skills-grid');
    grids.forEach((grid: HTMLElement) => {
      grid.addEventListener('mousemove', (e: MouseEvent) => {
        const rect = grid.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        grid.style.setProperty('--mouse-x', `${x}px`);
        grid.style.setProperty('--mouse-y', `${y}px`);
      });
    });

    // ── Magnetic Buttons Effect ──────────────────────────────────────
    const magneticButtons = this.host.nativeElement.querySelectorAll('.primary-action, .secondary-action, .contact-cta');
    magneticButtons.forEach((btn: HTMLElement) => {
      btn.addEventListener('mousemove', (e: MouseEvent) => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate(0px, 0px)';
      });
    });

    // ── Timeline Progress Scroll Logic & Smart Header ──────────────
    const timelineList = this.host.nativeElement.querySelector('.timeline-list');
    const header = this.host.nativeElement.querySelector('.site-nav');
    let lastScrollY = window.scrollY;

    window.addEventListener('scroll', () => {
      // Smart Header Logic
      const currentScrollY = window.scrollY;
      if (header) {
        if (currentScrollY > 50) {
          header.classList.add('header-scrolled');
          if (currentScrollY > lastScrollY && currentScrollY > 200) {
            header.classList.add('header-hidden');
          } else {
            header.classList.remove('header-hidden');
          }
        } else {
          header.classList.remove('header-scrolled');
          header.classList.remove('header-hidden');
        }
      }
      lastScrollY = currentScrollY;

      // Global Scroll Progress
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? (currentScrollY / docHeight) * 100 : 0;
      this.scrollProgress.set(progress);

      // Timeline Logic
      if (timelineList) {
        const rect = timelineList.getBoundingClientRect();
        const windowHeight = window.innerHeight;
        // If top of timeline is below window, it's 0%
        // If bottom of timeline is above window center, it's 100%
        const start = windowHeight / 1.5;
        const end = windowHeight / 3;
        
        let progress = 0;
        if (rect.top > start) {
          progress = 0;
        } else if (rect.bottom < end) {
          progress = 100;
        } else {
          const totalDistance = rect.height + start - end;
          const currentDistance = start - rect.top;
          progress = Math.min(100, Math.max(0, (currentDistance / totalDistance) * 100));
        }
        timelineList.style.setProperty('--timeline-scroll', `${progress}%`);
      }
    });

    // ── Testimonial Carousel Drag-to-Scroll ──────────────────────────
    const testimonialGrid = this.host.nativeElement.querySelector('.testimonial-grid');
    if (testimonialGrid) {
      let isDown = false;
      let startX: number;
      let scrollLeft: number;

      testimonialGrid.addEventListener('mousedown', (e: MouseEvent) => {
        isDown = true;
        testimonialGrid.style.cursor = 'grabbing';
        startX = e.pageX - testimonialGrid.offsetLeft;
        scrollLeft = testimonialGrid.scrollLeft;
      });
      testimonialGrid.addEventListener('mouseleave', () => {
        isDown = false;
        testimonialGrid.style.cursor = 'grab';
      });
      testimonialGrid.addEventListener('mouseup', () => {
        isDown = false;
        testimonialGrid.style.cursor = 'grab';
      });
      testimonialGrid.addEventListener('mousemove', (e: MouseEvent) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - testimonialGrid.offsetLeft;
        const walk = (x - startX) * 2; // scroll-fast
        testimonialGrid.scrollLeft = scrollLeft - walk;
      });
    }

    this.startTypingEffect();
  }

  private initCustomCursor(): void {
    const dot = this.host.nativeElement.querySelector('.custom-cursor-dot') as HTMLElement;
    const circle = this.host.nativeElement.querySelector('.custom-cursor-circle') as HTMLElement;
    
    if (dot && circle) {
      let mouseX = window.innerWidth / 2;
      let mouseY = window.innerHeight / 2;
      let circleX = mouseX;
      let circleY = mouseY;
      
      const onMouseMove = (e: MouseEvent) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.transform = `translate(calc(${mouseX}px - 50%), calc(${mouseY}px - 50%))`;
      };

      window.addEventListener('mousemove', onMouseMove);

      // Store rAF id to cancel on destroy — prevents infinite loop memory leak
      let rafId: number;
      const animateCircle = () => {
        circleX += (mouseX - circleX) * 0.15;
        circleY += (mouseY - circleY) * 0.15;
        circle.style.transform = `translate(calc(${circleX}px - 50%), calc(${circleY}px - 50%))`;
        rafId = requestAnimationFrame(animateCircle);
      };
      rafId = requestAnimationFrame(animateCircle);

      const interactables = document.querySelectorAll('a, button, input, textarea, .project-card, .skill-card-3d, .filter-btn');
      interactables.forEach(el => {
        el.addEventListener('mouseenter', () => circle.classList.add('hovered'));
        el.addEventListener('mouseleave', () => circle.classList.remove('hovered'));
      });

      // Cleanup on destroy — remove listener AND cancel animation loop
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('mousemove', onMouseMove);
        cancelAnimationFrame(rafId);
      });
    }
  }

  private initSkillCards(): void {
    const skillCards = this.host.nativeElement.querySelectorAll('.skill-card-3d');
    skillCards.forEach((card: HTMLElement) => {
      card.addEventListener('mousemove', (e: MouseEvent) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -12;
        const rotateY = ((x - centerX) / centerX) * 12;

        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
      });
    });
  }

  private startTypingEffect(): void {
    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    
    const type = () => {
      const currentFullRole = this.roles[roleIndex];
      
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
        roleIndex = (roleIndex + 1) % this.roles.length;
        typeSpeed = 500;
      }
      
      this.typingTimeout = setTimeout(type, typeSpeed);
    };
    
    type();
  }

  protected submitContact(): void {
    this.contactStatus.set('idle');

    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }

    this.contactStatus.set('sending');
    const payload = { ...this.contactForm.getRawValue(), source: 'CONTACT' as const };

    this.portfolio
      .sendMessage(payload)
      .pipe(finalize(() => this.contactStatus.update((status) => (status === 'sending' ? 'idle' : status))))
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
      return 'Champ obligatoire.';
    }

    if (control.hasError('email')) {
      return 'Adresse email invalide.';
    }

    if (control.hasError('minlength')) {
      return 'Contenu trop court.';
    }

    return 'Valeur invalide.';
  }

  protected scrollToTop(): void {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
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
        return project.technologies.split(',').map((tech) => tech.trim()).filter(Boolean);
      }
    }

    return [];
  }

  protected formatPeriod(experience: Experience): string {
    if (experience.end_date) {
      // Affiche Mois Année pour les stages/périodes courtes
      const start = this.formatMonthYear(experience.start_date);
      const end = this.formatMonthYear(experience.end_date);
      return `${start} - ${end}`;
    }
    // Affiche seulement l'année pour les postes en cours
    const start = this.formatYear(experience.start_date);
    return `${start} - Aujourd'hui`;
  }

  protected get mailtoHref(): string {
    const { name, email, subject, message } = this.contactForm.getRawValue();
    const body = [`Nom: ${name}`, `Email: ${email}`, '', message].join('\n');
    return `mailto:idrissomar757@gmail.com?subject=${encodeURIComponent(subject || 'Contact portfolio')}&body=${encodeURIComponent(body)}`;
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
