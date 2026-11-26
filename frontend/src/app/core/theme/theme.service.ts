import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly isDark = signal<boolean>(true);

  public readonly darkMode = this.isDark.asReadonly();

  public toggleTheme(): void {
    this.isDark.update((value) => !value);
    this.applyTheme();
  }

  public setDarkMode(isDark: boolean): void {
    this.isDark.set(isDark);
    this.applyTheme();
  }

  private applyTheme(): void {
    const isDark = this.isDark();
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }

  constructor() {
    this.applyTheme();
  }
}
