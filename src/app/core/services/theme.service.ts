/**
 * Theme Service
 * Manages application theme (light/dark mode)
 */

import { Injectable, signal, effect } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';

export type Theme = 'light' | 'dark' | 'auto';

const THEME_STORAGE_KEY = 'daily-notes-theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private document = inject(DOCUMENT);

  // Signal for current theme preference
  private _theme = signal<Theme>(this.loadThemePreference());

  // Signal for actual applied theme (resolved from 'auto')
  private _appliedTheme = signal<'light' | 'dark'>('light');

  // Read-only access to theme
  readonly theme = this._theme.asReadonly();

  // Read-only access to applied theme
  readonly appliedTheme = this._appliedTheme.asReadonly();

  // Check if dark mode is active
  readonly isDark = signal(false);

  constructor() {
    // Initialize theme
    this.applyTheme(this._theme());

    // Watch for system theme changes
    if (typeof window !== 'undefined' && window.matchMedia) {
      const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');

      darkModeQuery.addEventListener('change', () => {
        if (this._theme() === 'auto') {
          this.applyTheme('auto');
        }
      });
    }

    // Effect to apply theme whenever it changes
    effect(() => {
      const theme = this._theme();
      this.applyTheme(theme);
    });
  }

  /**
   * Set theme preference
   */
  setTheme(theme: Theme): void {
    this._theme.set(theme);
    this.saveThemePreference(theme);
  }

  /**
   * Toggle between light and dark
   */
  toggleTheme(): void {
    const current = this._appliedTheme();
    this.setTheme(current === 'light' ? 'dark' : 'light');
  }

  /**
   * Apply theme to document
   */
  private applyTheme(theme: Theme): void {
    const htmlElement = this.document.documentElement;

    let resolvedTheme: 'light' | 'dark';

    if (theme === 'auto') {
      resolvedTheme = this.getSystemTheme();
    } else {
      resolvedTheme = theme;
    }

    this._appliedTheme.set(resolvedTheme);
    this.isDark.set(resolvedTheme === 'dark');

    // Update HTML class
    if (resolvedTheme === 'dark') {
      htmlElement.classList.add('dark-theme');
    } else {
      htmlElement.classList.remove('dark-theme');
    }

    // Update color-scheme
    htmlElement.style.colorScheme = resolvedTheme;
  }

  /**
   * Get system theme preference
   */
  private getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined' || !window.matchMedia) {
      return 'light';
    }

    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    return darkModeQuery.matches ? 'dark' : 'light';
  }

  /**
   * Load theme preference from localStorage
   */
  private loadThemePreference(): Theme {
    if (typeof window === 'undefined') {
      return 'auto';
    }

    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'auto') {
      return saved;
    }

    return 'auto';
  }

  /**
   * Save theme preference to localStorage
   */
  private saveThemePreference(theme: Theme): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  }
}
