import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { NgSelectModule } from '@ng-select/ng-select';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-plan',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule, NgSelectModule, PaginationComponent],
    templateUrl: './plan.component.html',
    styleUrl: './plan.component.css'
})
export class PlanComponent implements OnInit {
    private global = inject(GlobalService);
    planForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedPlan: any = null;
    plans: any[] = [];
    pagedPlans: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    aiModels: any[] = [];

    analyticsLevels = ['None', 'Basic', 'Advanced'];
    brandingLevels = ['None', 'Basic', 'Full'];

    constructor() {
        this.planForm = new FormGroup({
            // 1. Plan Identity
            name: new FormControl('', [Validators.required]),
            displayName: new FormControl('', [Validators.required]),
            description: new FormControl(''),

            // 2. Pricing
            price: new FormControl(0, [Validators.required, Validators.min(0)]),
            yearlyPrice: new FormControl(null),
            isPublic: new FormControl(true),
            isActive: new FormControl(true),

            // 3. Usage Limits
            maxUsers: new FormControl(-1, [Validators.required]),
            maxConversationsPerMonth: new FormControl(-1, [Validators.required]),
            maxMessagesPerConversation: new FormControl(-1, [Validators.required]),
            maxStorage: new FormControl(-1, [Validators.required]),
            maxDocuments: new FormControl(-1, [Validators.required]),
            maxApiCallsPerMonth: new FormControl(-1, [Validators.required]),

            // 4. Features
            allowedAiModels: new FormControl([]),
            apiAccess: new FormControl(false),
            analyticsLevel: new FormControl('None'),
            customBranding: new FormControl('None'),
            webhooks: new FormControl(false),
            customIntegrations: new FormControl(false),

            // 5. Enterprise Toggles
            sso: new FormControl(false),
            customDomain: new FormControl(false),
            sla: new FormControl(false),
            compliance: new FormControl(false)
        });
    }

    ngOnInit() {
        this.loadPlans();
        this.loadAIModels();
    }

    loadPlans(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/plans?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    // Check if response has pagination data
                    if (response.data && Array.isArray(response.data)) {
                        this.plans = response.data;
                        this.pagination.total = response.total || response.data.length;
                        this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

                        // Calculate paged data
                        const start = (page - 1) * this.pagination.limit;
                        const end = start + this.pagination.limit;
                        this.pagedPlans = this.plans.slice(start, end);
                    }
                }
            },
            error: (err) => {
                console.error('Load plans error:', err);
            }
        });
    }

    changePage(page: number) {
        if (page >= 1 && page <= this.pagination.totalPages) {
            this.loadPlans(page);
        }
    }

    get pages(): number[] {
        const pages = [];
        for (let i = 1; i <= this.pagination.totalPages; i++) {
            pages.push(i);
        }
        return pages;
    }

    loadAIModels() {
        this.global.get<any>('/api/v1/llms').subscribe({
            next: (response) => {
                if (response.success) {
                    this.aiModels = response.data
                        .filter((llm: any) => llm.isActive)
                        .map((llm: any) => ({
                            id: llm.name,
                            name: llm.displayName
                        }));
                }
            },
            error: (err) => {
                console.error('Load AI models error:', err);
            }
        });
    }

    addPlan() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedPlan = null;
        this.planForm.reset({
            price: 0,
            isPublic: true,
            isActive: true,
            maxUsers: -1,
            maxConversationsPerMonth: -1,
            maxMessagesPerConversation: -1,
            maxStorage: -1,
            maxDocuments: -1,
            maxApiCallsPerMonth: -1,
            analyticsLevel: 'None',
            customBranding: 'None',
            allowedAiModels: [],
            apiAccess: false,
            webhooks: false,
            customIntegrations: false,
            sso: false,
            customDomain: false,
            sla: false,
            compliance: false
        });
    }

    editPlan(plan: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedPlan = plan;
        this.planForm.patchValue({
            ...plan,
            price: Number(plan.price),
            yearlyPrice: plan.yearlyPrice ? Number(plan.yearlyPrice) : null
        });
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedPlan = null;
    }

    onSubmit() {
        if (this.planForm.valid) {
            const formData = this.planForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/plans/${this.selectedPlan.id}`, formData)
                : this.global.post<any>('/api/v1/plans', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Plan updated successfully' : 'Plan created successfully');
                        this.loadPlans();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(response.message || 'Failed to save plan');
                    }
                },
                error: (err) => {
                    console.error('Save plan error:', err);
                    this.global.error(err.error?.message || 'An error occurred while saving the plan');
                }
            });
        } else {
            this.markFormGroupTouched(this.planForm);
        }
    }

    async deletePlan(plan: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/plans/${plan.id}`,
            `Are you sure you want to delete the plan "${plan.displayName}"?`
        );
        if (confirmed) {
            this.loadPlans();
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
