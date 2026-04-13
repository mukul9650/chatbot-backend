import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
export interface Permission {
    id: string;
    name: string;
    description?: string;
    resource: string;
    action: string;
}

export interface BackendRole {
    id: string;
    tenantId?: string;
    name: string;
    description: string;
    isSystem: boolean;
    backendRolePermissions?: {
        permission: Permission;
    }[];
}

export interface BackendMenu {
    id: string;
    name: string;
    displayName: string;
    parentId: string | null;
    order: number;
    children?: BackendMenu[];
}

@Injectable({
    providedIn: 'root'
})
export class BackendRoleService {
    private http = inject(HttpClient);
    private readonly API_URL = 'http://localhost:3000/api/v1/backend-roles';
    private readonly MENU_API_URL = 'http://localhost:3000/api/v1/menus';

    getRoles(page: number = 1, limit: number = 10, tenantId?: string, systemOnly: boolean = false): Observable<any> {
        let params: any = { page, limit };
        if (tenantId) params.tenantId = tenantId;
        if (systemOnly) params.systemOnly = 'true';

        return this.http.get<any>(this.API_URL, { params });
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

    getPermissions(): Observable<any> {
        return this.http.get<any>(`${this.API_URL}/permissions/list`);
    }

    getMenuHierarchy(): Observable<any> {
        return this.http.get<any>(`${this.MENU_API_URL}/hierarchy`);
    }
}
