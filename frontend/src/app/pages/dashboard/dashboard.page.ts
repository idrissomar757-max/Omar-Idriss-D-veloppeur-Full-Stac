import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PortfolioService } from '../../core/portfolio/portfolio.service';
import { BrandComponent } from '../../shared/brand/brand.component';
import { DashboardData, Message, Project, Skill } from '../../core/portfolio/portfolio.models';

type DashTab = 'overview' | 'projects' | 'skills' | 'messages';

@Component({
  selector: 'app-dashboard-page',
  imports: [ReactiveFormsModule, BrandComponent],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.css',
})
export class DashboardPage {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly portfolio = inject(PortfolioService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly activeTab = signal<DashTab>('overview');
  protected readonly isLoading = signal(true);
  protected readonly data = signal<DashboardData | null>(null);

  // ── Computed stats ────────────────────────────────────────
  protected readonly stats = computed(() => {
    const d = this.data();
    if (!d) return null;
    return {
      projects: d.projects.length,
      skills: d.skills.length,
      messages: d.messages.length,
      unread: d.messages.filter((m) => !m.is_read).length,
      requests: d.requests.length,
    };
  });

  protected readonly sortedMessages = computed(() =>
    [...(this.data()?.messages ?? [])].sort(
      (a, b) => new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime(),
    ),
  );

  protected readonly publishedProjects = computed(() =>
    (this.data()?.projects ?? []).filter((p) => p.is_published !== false),
  );

  constructor() {
    this.portfolio
      .getDashboardData()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (d) => this.data.set(d),
        error: () => this.data.set(null),
      });
  }

  protected setTab(tab: DashTab): void {
    this.activeTab.set(tab);
  }

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => this.router.navigateByUrl('/login'),
      error: () => this.router.navigateByUrl('/login'),
    });
  }

  protected formatDate(value?: string): string {
    if (!value) return '—';
    return new Date(value).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  protected getTechnologies(project: Project): string[] {
    if (Array.isArray(project.technologies)) return project.technologies;
    if (typeof project.technologies === 'string') {
      try {
        const p = JSON.parse(project.technologies);
        return Array.isArray(p) ? p : [];
      } catch {
        return project.technologies
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
      }
    }
    return [];
  }
}
