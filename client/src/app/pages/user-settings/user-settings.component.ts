import { Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { SettingsService } from '../../services/settings.service';
import { ThemeService, Theme } from '../../services/theme.service';

@Component({
    selector: 'app-user-settings',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule],
    templateUrl: './user-settings.component.html',
    styleUrl: './user-settings.component.css'
})
export class UserSettingsComponent implements OnInit {
    private globalService = inject(GlobalService);
    private settingsService = inject(SettingsService);
    private themeService = inject(ThemeService);

    activeTab: 'profile' | 'preferences' | 'sessions' = 'profile';
    isLoading: boolean = true;
    isSavingProfile: boolean = false;
    isSavingPreferences: boolean = false;

    profileForm: FormGroup;
    preferencesForm: FormGroup;

    user = {
        name: '',
        email: '',
        phone: '',
        designation: '',
        department: '',
        bio: '',
        avatar: ''
    };

    sessions = [
        {
            id: '1',
            device: 'MacBook Pro 16"',
            location: 'San Francisco, CA',
            ip: '192.168.1.1',
            lastActive: 'Active now',
            isCurrent: true,
            browser: 'Chrome'
        },
        {
            id: '2',
            device: 'iPhone 15 Pro',
            location: 'San Francisco, CA',
            ip: '192.168.1.45',
            lastActive: '2 hours ago',
            isCurrent: false,
            browser: 'Safari'
        },
        {
            id: '3',
            device: 'Windows PC',
            location: 'New York, NY',
            ip: '10.0.0.12',
            lastActive: 'Yesterday at 4:30 PM',
            isCurrent: false,
            browser: 'Firefox'
        }
    ];

    constructor() {
        // Profile Form
        this.profileForm = new FormGroup({
            name: new FormControl(this.user.name, [Validators.required]),
            email: new FormControl(this.user.email, [Validators.required, Validators.email]),
            phone: new FormControl(this.user.phone, [Validators.required]),
            designation: new FormControl(this.user.designation),
            department: new FormControl(this.user.department),
            bio: new FormControl(this.user.bio),
            avatar: new FormControl(this.user.avatar)
        });

        // Preferences Form
        this.preferencesForm = new FormGroup({
            theme: new FormControl('light'),
            emailNotifications: new FormControl(true),
            pushNotifications: new FormControl(false),
            marketingEmails: new FormControl(false),
            language: new FormControl('en'),
            timezone: new FormControl('UTC')
        });
    }

    ngOnInit(): void {
        this.loadProfile();
        this.loadSessions();

        // Apply theme changes immediately when the form value changes
        this.preferencesForm.get('theme')?.valueChanges.subscribe((theme: Theme) => {
            this.themeService.setTheme(theme);
        });
    }

    loadProfile(): void {
        this.globalService.get<any>('/api/v1/users/profile').subscribe({
            next: (response) => {
                if (response.success) {
                    const data = response.data;
                    this.user = {
                        name: data.name || '',
                        email: data.email || '',
                        phone: data.phone || '',
                        designation: data.designation || '',
                        department: data.department || '',
                        bio: data.bio || '',
                        avatar: data.avatar || `https://ui-avatars.com/api/?name=${data.name || data.email}&background=6366f1&color=fff&size=256`
                    };

                    this.profileForm.patchValue(this.user);

                    if (data.settings) {
                        this.preferencesForm.patchValue(data.settings);
                    }
                }
                this.isLoading = false;
            },
            error: (err) => {
                console.error('Error loading profile:', err);
                this.isLoading = false;
            }
        });
    }

    loadSessions(): void {
        this.globalService.get<any>('/api/v1/users/sessions').subscribe({
            next: (response) => {
                if (response.success) {
                    this.sessions = response.data.map((s: any) => ({
                        id: s.id,
                        device: s.userAgent || 'Unknown Device',
                        location: s.ipAddress || 'Unknown Location',
                        ip: s.ipAddress || '0.0.0.0',
                        lastActive: this.formatLastActive(s.updatedAt),
                        isCurrent: s.token === localStorage.getItem('auth_token'),
                        browser: this.parseUserAgent(s.userAgent)
                    }));
                }
            },
            error: (err) => {
                console.error('Error loading sessions:', err);
            }
        });
    }

    private formatLastActive(date: string): string {
        const lastActive = new Date(date);
        const now = new Date();
        const diffInSeconds = Math.floor((now.getTime() - lastActive.getTime()) / 1000);

        if (diffInSeconds < 60) return 'Active now';
        if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
        if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
        return lastActive.toLocaleDateString();
    }

    private parseUserAgent(ua: string | null): string {
        if (!ua) return 'Unknown';
        if (ua.includes('Chrome')) return 'Chrome';
        if (ua.includes('Firefox')) return 'Firefox';
        if (ua.includes('Safari')) return 'Safari';
        if (ua.includes('Edge')) return 'Edge';
        return 'Browser';
    }

    setActiveTab(tab: 'profile' | 'preferences' | 'sessions'): void {
        this.activeTab = tab;
    }

    // Save profile
    saveProfile(): void {
        if (this.profileForm.valid) {
            this.isSavingProfile = true;
            this.globalService.put<any>('/api/v1/users/profile', this.profileForm.value).subscribe({
                next: (response) => {
                    this.isSavingProfile = false;
                    if (response.success) {
                        this.globalService.success('Profile updated successfully');
                        this.user = { ...this.user, ...response.data };
                    }
                },
                error: (err) => {
                    this.isSavingProfile = false;
                    console.error('Error updating profile:', err);
                    this.globalService.error('Failed to update profile');
                }
            });
        } else {
            this.globalService.warning('Please fill all required fields');
        }
    }

    // Save preferences
    savePreferences(): void {
        if (this.preferencesForm.valid) {
            this.isSavingPreferences = true;
            this.settingsService.updateSettings(this.preferencesForm.value).subscribe({
                next: (response) => {
                    this.isSavingPreferences = false;
                    if (response.success) {
                        this.globalService.success('Preferences saved successfully');
                    }
                },
                error: (err) => {
                    this.isSavingPreferences = false;
                    console.error('Error saving preferences:', err);
                    this.globalService.error('Failed to save preferences');
                }
            });
        }
    }

    // Revoke session
    async revokeSession(sessionId: string) {
        const confirmed = await this.globalService.confirmDelete(
            `/api/v1/users/sessions/${sessionId}`,
            'Are you sure you want to log out from this device?'
        );
        if (confirmed) {
            this.loadSessions();
        }
    }

    // Handle avatar upload
    onAvatarChange(event: any): void {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e: any) => {
                const avatarData = e.target.result;
                this.profileForm.patchValue({ avatar: avatarData });
                this.user.avatar = avatarData;

                // Optionally auto-save avatar
                this.saveProfile();
            };
            reader.readAsDataURL(file);
        }
    }
}
