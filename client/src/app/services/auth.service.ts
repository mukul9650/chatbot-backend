import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, BehaviorSubject } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private http = inject(HttpClient);
    private readonly TOKEN_KEY = 'auth_token';
    private readonly USER_KEY = 'auth_user';
    private readonly API_URL = 'http://localhost:3000/api/v1/auth';
    private authSubject = new BehaviorSubject<boolean>(this.isAuthenticated());
    auth$ = this.authSubject.asObservable();

    constructor() { }

    login(email: string, password: string): Observable<any> {
        return this.http.post<any>(`${this.API_URL}/login`, { email, password }).pipe(
            tap(response => {
                if (response.success && response.data?.accessToken) {
                    localStorage.setItem(this.TOKEN_KEY, response.data.accessToken);
                    localStorage.setItem(this.USER_KEY, JSON.stringify(response.data));
                    this.authSubject.next(true);
                }
            })
        );
    }

    logout(): void {
        localStorage.removeItem(this.TOKEN_KEY);
        localStorage.removeItem(this.USER_KEY);
        this.authSubject.next(false);
    }

    isAuthenticated(): boolean {
        const token = localStorage.getItem(this.TOKEN_KEY);
        return !!token;
    }

    getToken(): string | null {
        return localStorage.getItem(this.TOKEN_KEY);
    }

    getUser(): any {
        const user = localStorage.getItem(this.USER_KEY);
        return user ? JSON.parse(user) : null;
    }

    hasPermission(resource: string, action: string): boolean {
        const userData = this.getUser();
        if (!userData || !userData.admin) return false;

        // SUPER_ADMIN has all permissions
        if (userData.admin.role === 'SUPER_ADMIN') return true;

        const permissions = userData.admin.permissions || [];
        return permissions.some((p: any) => p.resource === resource && p.action === action);
    }

    hasAnyPermission(resource: string): boolean {
        const userData = this.getUser();
        if (!userData || !userData.admin) return false;

        if (userData.admin.role === 'SUPER_ADMIN') return true;

        const permissions = userData.admin.permissions || [];
        return permissions.some((p: any) => p.resource === resource);
    }

    hasRole(roleName: string): boolean {
        const userData = this.getUser();
        return userData?.admin?.role === roleName;
    }
}
