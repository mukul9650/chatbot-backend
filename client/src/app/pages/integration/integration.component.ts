import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-integration',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './integration.component.html',
    styleUrl: './integration.component.css'
})
export class IntegrationComponent implements OnInit {
    private global = inject(GlobalService);
    integrationForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedIntegration: any = null;
    integrations: any[] = [];
    pagedIntegrations: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.integrationForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            slug: new FormControl('', [Validators.required]),
            icon: new FormControl(''),
            description: new FormControl(''),
            category: new FormControl(''),
            status: new FormControl('disconnected'),
            version: new FormControl(''),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        this.loadIntegrations();
    }

    loadIntegrations(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/integrations?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    if (response.data && Array.isArray(response.data)) {
                        this.integrations = response.data;
                        this.pagination.total = response.total || response.data.length;
                        this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

                        // Calculate paged data
                        const start = (page - 1) * this.pagination.limit;
                        const end = start + this.pagination.limit;
                        this.pagedIntegrations = this.integrations.slice(start, end);
                    }
                }
            },
            error: (err) => {
                console.error('Load integrations error:', err);
            }
        });
    }

    changePage(page: number) {
        if (page >= 1 && page <= this.pagination.totalPages) {
            this.loadIntegrations(page);
        }
    }

    addIntegration() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedIntegration = null;
        this.integrationForm.reset({
            status: 'disconnected',
            isActive: true
        });
    }

    editIntegration(integration: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedIntegration = integration;
        this.integrationForm.patchValue(integration);
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedIntegration = null;
    }

    onSubmit() {
        if (this.integrationForm.valid) {
            const formData = this.integrationForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/integrations/${this.selectedIntegration.id}`, formData)
                : this.global.post<any>('/api/v1/integrations', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Integration updated successfully' : 'Integration created successfully');
                        this.loadIntegrations();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(this.global.extractError(response));
                    }
                },
                error: (err) => {
                    console.error('Save Integration error:', err);
                    this.global.error(this.global.extractError(err));
                }
            });
        } else {
            this.markFormGroupTouched(this.integrationForm);
        }
    }

    async deleteIntegration(integration: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/integrations/${integration.id}`,
            `Are you sure you want to delete "${integration.name}"?`
        );
        if (confirmed) {
            this.loadIntegrations();
        }
    }

    private markFormGroupTouched(formGroup: FormGroup) {
        Object.values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            if ((control as any).controls) {
                this.markFormGroupTouched(control as FormGroup);
            }
        });
    }
}
