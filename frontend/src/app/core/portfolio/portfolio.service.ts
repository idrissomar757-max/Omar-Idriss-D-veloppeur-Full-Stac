import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, of, map, throwError } from 'rxjs';
import { API_URL } from '../api/api.config';
import {
  ClientRequest,
  DashboardData,
  Experience,
  Message,
  MessagePayload,
  NotificationItem,
  Profile,
  Project,
  PublicPortfolioData,
  ServiceItem,
  Skill,
  Testimonial,
  Transaction,
} from './portfolio.models';
import { FALLBACK_PROJECTS } from './portfolio.mock';
import { toAssetPath } from './project-media';

@Injectable({
  providedIn: 'root',
})
export class PortfolioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  /** False on static hosting: the contact form then hands the message to the email app. */
  readonly canSendMessages = !!this.apiUrl;

  getPublicPortfolio(): Observable<PublicPortfolioData> {
    return forkJoin({
      profiles: this.getSafe<Profile[]>('/profiles', []),
      skills: this.getSafe<Skill[]>('/skills', []),
      experiences: this.getSafe<Experience[]>('/experiences', []),
      projects: this.getSafe<Project[]>('/projects', FALLBACK_PROJECTS).pipe(
        map((projects) =>
          projects.length > 0 ? this.mergeProjects(projects, FALLBACK_PROJECTS) : FALLBACK_PROJECTS,
        ),
      ),
      services: this.getSafe<ServiceItem[]>('/services', []),
      testimonials: this.getSafe<Testimonial[]>('/testimonials', []),
    });
  }

  getProject(slug: string): Observable<Project | null> {
    return this.getSafe<Project | null>(`/projects/by-slug/${encodeURIComponent(slug)}`, null).pipe(
      map((project) =>
        project
          ? this.enrichProject(project)
          : (FALLBACK_PROJECTS.find((fallback) => fallback.slug === slug) ?? null),
      ),
    );
  }

  private enrichProject(apiProject: Project): Project {
    const fallback = FALLBACK_PROJECTS.find((project) => project.slug === apiProject.slug);
    return fallback
      ? {
          ...fallback,
          ...apiProject,
          screenshots: fallback.screenshots,
          key_features: fallback.key_features,
          problem: fallback.problem,
          solution: fallback.solution,
          cover_image: fallback.cover_image,
        }
      : {
          ...apiProject,
          cover_image: apiProject.cover_image && toAssetPath(apiProject.cover_image),
          screenshots: apiProject.screenshots?.map(toAssetPath),
        };
  }

  private mergeProjects(apiProjects: Project[], fallbackProjects: Project[]): Project[] {
    const merged = apiProjects.map((project) => this.enrichProject(project));

    // Add any fallback projects that are not present in apiProjects
    fallbackProjects.forEach((fallback) => {
      if (!merged.find((m) => m.slug === fallback.slug)) {
        merged.push(fallback);
      }
    });

    return merged;
  }

  getDashboardData(): Observable<DashboardData> {
    return forkJoin({
      profiles: this.getSafe<Profile[]>('/profiles', []),
      skills: this.getSafe<Skill[]>('/skills', []),
      experiences: this.getSafe<Experience[]>('/experiences', []),
      projects: this.getSafe<Project[]>('/projects', []),
      services: this.getSafe<ServiceItem[]>('/services', []),
      testimonials: this.getSafe<Testimonial[]>('/testimonials', []),
      requests: this.getSafe<ClientRequest[]>('/requests', []),
      transactions: this.getSafe<Transaction[]>('/transactions', []),
      messages: this.getSafe<Message[]>('/messages', []),
      notifications: this.getSafe<NotificationItem[]>('/notifications', []),
    });
  }

  sendMessage(payload: MessagePayload): Observable<Message> {
    if (!this.apiUrl) {
      return throwError(() => new Error('No API configured'));
    }
    return this.http.post<Message>(`${this.apiUrl}/messages`, payload);
  }

  private getSafe<T>(path: string, fallback: T): Observable<T> {
    if (!this.apiUrl) {
      return of(fallback);
    }
    return this.http.get<T>(`${this.apiUrl}${path}`).pipe(catchError(() => of(fallback)));
  }
}
