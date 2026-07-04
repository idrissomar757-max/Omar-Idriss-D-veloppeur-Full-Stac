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
    
    if (isDark) {
      document.documentElement.style.setProperty('--bg', '#090909');
      document.documentElement.style.setProperty('--p', '#eee9df');
      document.documentElement.style.setProperty('--m', 'rgba(238, 233, 223, 0.58)');
      document.documentElement.style.setProperty('--s', 'rgba(238, 233, 223, 0.34)');
      document.documentElement.style.setProperty('--l', 'rgba(238, 233, 223, 0.1)');
      document.documentElement.style.setProperty('--g', '#a98745');
    } else {
      document.documentElement.style.setProperty('--bg', '#f5f2ed');
      document.documentElement.style.setProperty('--p', '#1a1a1a');
      document.documentElement.style.setProperty('--m', 'rgba(26, 26, 26, 0.65)');
      document.documentElement.style.setProperty('--s', 'rgba(26, 26, 26, 0.45)');
      document.documentElement.style.setProperty('--l', 'rgba(26, 26, 26, 0.1)');
      document.documentElement.style.setProperty('--g', '#8b7355');
    }
  }

  constructor() {
    this.applyTheme();
  }
}