import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark' | 'auto';

@Injectable({
    providedIn: 'root'
})
export class ThemeService {
    private themeSignal = signal<Theme>('light');
    theme = this.themeSignal.asReadonly();

    constructor() {
        // Listen for system theme changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (this.themeSignal() === 'auto') {
                this.applyTheme('auto');
            }
        });
    }

    setTheme(theme: Theme): void {
        this.themeSignal.set(theme);
        this.applyTheme(theme);
    }

    private applyTheme(theme: Theme): void {
        let isDark = false;
        if (theme === 'dark') {
            isDark = true;
        } else if (theme === 'auto') {
            isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        }

        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }
}
