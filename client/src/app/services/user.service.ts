import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface User {
    id: string;
    email: string;
    name: string;
    isActive: boolean;
    userRoles?: {
        role: {
            id: string;
            name: string;
        }
    }[];
}

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:3000/api/v1/users';

    getAdminUsers(page: number = 1, limit: number = 10): Observable<any> {
        return this.http.get<any>(`${this.API_URL}?page=${page}&limit=${limit}`);
    }

    createAdminUser(userData: any): Observable<any> {
        return this.http.post<any>(this.API_URL, userData);
    }

    updateAdminUser(id: string, userData: any): Observable<any> {
        return this.http.put<any>(`${this.API_URL}/${id}`, userData);
    }

    deleteAdminUser(id: string): Observable<any> {
        return this.http.delete<any>(`${this.API_URL}/${id}`);
    }

    getProfile(): Observable<any> {
        return this.http.get<any>(`${this.API_URL}/profile`);
    }

    updateProfile(profileData: any): Observable<any> {
        return this.http.put<any>(`${this.API_URL}/profile`, profileData);
    }
}
