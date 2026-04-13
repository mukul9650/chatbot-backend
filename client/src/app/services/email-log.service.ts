import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GlobalService } from './global.service';

export interface EmailSendLog {
    id: string;
    templateKey: string;
    to: string;
    subject: string;
    status: 'SENT' | 'FAILED';
    errorMessage?: string | null;
    tenantId?: string | null;
    companyId?: string | null;
    metadata?: Record<string, unknown> | null;
    createdAt: string;
    tenant?: { id: string; name: string; slug: string } | null;
    company?: { id: string; name: string } | null;
}

export interface EmailLogListResponse {
    success: boolean;
    data: {
        items: EmailSendLog[];
        total: number;
        page: number;
        limit: number;
    };
}

export interface EmailLogListParams {
    page?: number;
    limit?: number;
    templateKey?: string;
    to?: string;
    status?: 'SENT' | 'FAILED';
    tenantId?: string;
    companyId?: string;
}

@Injectable({
    providedIn: 'root'
})
export class EmailLogService {
    private global = inject(GlobalService);
    private readonly base = '/api/v1/email';

    list(params: EmailLogListParams = {}): Observable<EmailLogListResponse> {
        const q = new URLSearchParams();
        if (params.page != null) q.set('page', String(params.page));
        if (params.limit != null) q.set('limit', String(params.limit));
        if (params.templateKey) q.set('templateKey', params.templateKey);
        if (params.to) q.set('to', params.to);
        if (params.status) q.set('status', params.status);
        if (params.tenantId) q.set('tenantId', params.tenantId);
        if (params.companyId) q.set('companyId', params.companyId);
        const query = q.toString();
        return this.global.get<EmailLogListResponse>(`${this.base}/logs${query ? '?' + query : ''}`);
    }
}
