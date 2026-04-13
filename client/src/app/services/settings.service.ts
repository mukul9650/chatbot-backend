import { Injectable, inject, signal } from '@angular/core';
import { GlobalService } from './global.service';
import { ThemeService, Theme } from './theme.service';
import { tap } from 'rxjs';

export interface UserSettings {
    theme: Theme;
    emailNotifications: boolean;
    pushNotifications: boolean;
    marketingEmails: boolean;
    language: string;
    timezone: string;
}

@Injectable({
    providedIn: 'root'
})
export class SettingsService {
    private globalService = inject(GlobalService);
    private themeService = inject(ThemeService);

    private settingsSignal = signal<UserSettings | null>(null);
    settings = this.settingsSignal.asReadonly();
    private isInitializing = false;

    init(): void {
        if (this.isInitializing) return;
        this.isInitializing = true;

        this.globalService.get<any>('/api/v1/users/profile').subscribe({
            next: (response) => {
                if (response.success && response.data.settings) {
                    this.updateLocalSettings(response.data.settings);
                }
                this.isInitializing = false;
            },
            error: () => {
                this.isInitializing = false;
            }
        });
    }

    updateSettings(settings: Partial<UserSettings>) {
        return this.globalService.put<any>('/api/v1/users/profile', { settings }).pipe(
            tap(response => {
                if (response.success) {
                    this.updateLocalSettings(response.data.settings);
                }
            })
        );
    }

    private updateLocalSettings(settings: UserSettings): void {
        this.settingsSignal.set(settings);
        if (settings.theme) {
            this.themeService.setTheme(settings.theme);
        }
    }
}
