import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EmailLogService, EmailSendLog, EmailLogListParams } from '../../services/email-log.service';
import { GlobalService } from '../../services/global.service';

@Component({
    selector: 'app-email-logs',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    templateUrl: './email-logs.component.html',
    styleUrl: './email-logs.component.css'
})
export class EmailLogsComponent implements OnInit {
    private logService = inject(EmailLogService);
    private global = inject(GlobalService);

    logs: EmailSendLog[] = [];
    total = 0;
    page = 1;
    limit = 20;
    isLoading = false;

    filterTemplateKey = '';
    filterTo = '';
    filterStatus: '' | 'SENT' | 'FAILED' = '';

    readonly templateKeys = [
        'tenant_invite', 'onboarding_client', 'plan_expiring_soon', 'plan_expired', 'plan_renewed',
        'password_reset', 'subscription_cancelled', 'payment_failed', 'trial_ending_soon', 'welcome_after_signup'
    ];

    ngOnInit(): void {
        this.loadLogs();
    }

    loadLogs(): void {
        this.isLoading = true;
        const params: EmailLogListParams = { page: this.page, limit: this.limit };
        if (this.filterTemplateKey) params.templateKey = this.filterTemplateKey;
        if (this.filterTo.trim()) params.to = this.filterTo.trim();
        if (this.filterStatus) params.status = this.filterStatus;
        this.logService.list(params).subscribe({
            next: (res) => {
                if (res.success && res.data) {
                    this.logs = res.data.items;
                    this.total = res.data.total;
                    this.page = res.data.page;
                    this.limit = res.data.limit;
                }
                this.isLoading = false;
            },
            error: (err) => {
                this.global.error(err.error?.error || err.error?.message || 'Failed to load email logs');
                this.isLoading = false;
            }
        });
    }

    applyFilters(): void {
        this.page = 1;
        this.loadLogs();
    }

    clearFilters(): void {
        this.filterTemplateKey = '';
        this.filterTo = '';
        this.filterStatus = '';
        this.page = 1;
        this.loadLogs();
    }

    pagePrev(): void {
        if (this.page > 1) {
            this.page--;
            this.loadLogs();
        }
    }

    pageNext(): void {
        const maxPage = Math.ceil(this.total / this.limit) || 1;
        if (this.page < maxPage) {
            this.page++;
            this.loadLogs();
        }
    }

    get maxPage(): number {
        return Math.max(1, Math.ceil(this.total / this.limit));
    }

    formatDate(iso: string): string {
        if (!iso) return '–';
        const d = new Date(iso);
        return d.toLocaleString();
    }
}
