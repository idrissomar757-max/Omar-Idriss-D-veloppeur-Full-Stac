import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, of, map } from 'rxjs';
import { API_BASE_URL } from '../api/api.config';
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

@Injectable({
  providedIn: 'root',
})
export class PortfolioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = API_BASE_URL;

  getPublicPortfolio(): Observable<PublicPortfolioData> {
    return forkJoin({
      profiles: this.getSafe<Profile[]>('/profiles', []),
      skills: this.getSafe<Skill[]>('/skills', []),
      experiences: this.getSafe<Experience[]>('/experiences', []),
      projects: this.getSafe<Project[]>('/projects', FALLBACK_PROJECTS).pipe(
        map(projects => projects.length > 0 ? this.mergeProjects(projects, FALLBACK_PROJECTS) : FALLBACK_PROJECTS)
      ),
      services: this.getSafe<ServiceItem[]>('/services', []),
      testimonials: this.getSafe<Testimonial[]>('/testimonials', []),
    });
  }

  private mergeProjects(apiProjects: Project[], fallbackProjects: Project[]): Project[] {
    const merged = apiProjects.map(apiProj => {
      const fallback = fallbackProjects.find(f => f.slug === apiProj.slug);
      if (fallback) {
        return { ...fallback, ...apiProj, screenshots: fallback.screenshots, key_features: fallback.key_features, problem: fallback.problem, solution: fallback.solution, cover_image: fallback.cover_image };
      }
      return apiProj;
    });

    // Add any fallback projects that are not present in apiProjects
    fallbackProjects.forEach(fallback => {
      if (!merged.find(m => m.slug === fallback.slug)) {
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
    return this.http.post<Message>(`${this.apiUrl}/messages`, payload);
  }

  private getSafe<T>(path: string, fallback: T): Observable<T> {
    return this.http.get<T>(`${this.apiUrl}${path}`).pipe(catchError(() => of(fallback)));
  }
}
