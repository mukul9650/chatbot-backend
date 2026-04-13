import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GlobalService } from './global.service';

export interface EmailTemplate {
    id: string;
    key: string;
    name: string;
    description?: string | null;
    subject: string;
    bodyHtml: string;
    bodyText?: string | null;
    variableNames?: string[] | null;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface EmailTemplateListResponse {
    success: boolean;
    data: {
        items: EmailTemplate[];
        total: number;
        page: number;
        limit: number;
    };
}

@Injectable({
    providedIn: 'root'
})
export class EmailTemplateService {
    private global = inject(GlobalService);
    private readonly base = '/api/v1/email';

    list(page: number = 1, limit: number = 50): Observable<EmailTemplateListResponse> {
        return this.global.get<EmailTemplateListResponse>(`${this.base}/templates?page=${page}&limit=${limit}`);
    }

    getByKey(key: string): Observable<{ success: boolean; data: EmailTemplate }> {
        return this.global.get<{ success: boolean; data: EmailTemplate }>(`${this.base}/templates/${encodeURIComponent(key)}`);
    }

    create(body: Partial<EmailTemplate>): Observable<{ success: boolean; data: EmailTemplate }> {
        return this.global.post<{ success: boolean; data: EmailTemplate }>(`${this.base}/templates`, body);
    }

    update(id: string, body: Partial<EmailTemplate>): Observable<{ success: boolean; data: EmailTemplate }> {
        return this.global.patch<{ success: boolean; data: EmailTemplate }>(`${this.base}/templates/${id}`, body);
    }
}
