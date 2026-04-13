import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Permission {
    id: string;
    name: string;
    description: string;
    resource: string;
    action: string;
}

export interface Role {
    id: string;
    name: string;
    description: string;
    isSystem: boolean;
    rolePermissions?: {
        permission: Permission;
    }[];
}

@Injectable({
    providedIn: 'root'
})
export class RoleService {
    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:3000/api/v1/roles';

    getRoles(tenantId?: string): Observable<any> {
        const params: any = tenantId ? { tenantId } : {};
        return this.http.get<any>(this.API_URL, { params });
    }

    getPermissions(): Observable<any> {
        return this.http.get<any>(`${this.API_URL}/permissions`);
    }

    createRole(roleData: any): Observable<any> {
        return this.http.post<any>(this.API_URL, roleData);
    }

    updateRole(id: string, roleData: any): Observable<any> {
        return this.http.put<any>(`${this.API_URL}/${id}`, roleData);
    }

    deleteRole(id: string): Observable<any> {
        return this.http.delete<any>(`${this.API_URL}/${id}`);
    }

    getClientMenuHierarchy(): Observable<any> {
        return this.http.get<any>(`http://localhost:3000/api/v1/client-menus/hierarchy`);
    }
}
