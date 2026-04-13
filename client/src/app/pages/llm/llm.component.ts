import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-llm',
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './llm.component.html',
    styleUrl: './llm.component.css'
})
export class LLMComponent implements OnInit {
    private global = inject(GlobalService);
    llmForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedLLM: any = null;
    llms: any[] = [];
    pagedLLMs: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.llmForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            displayName: new FormControl('', [Validators.required]),
            provider: new FormControl('', [Validators.required]),
            description: new FormControl(''),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        this.loadLLMs();
    }

    loadLLMs(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/llms?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    // Check if response has pagination data
                    if (response.data && Array.isArray(response.data)) {
                        this.llms = response.data;
                        this.pagination.total = response.total || response.data.length;
                        this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

                        // Calculate paged data
                        const start = (page - 1) * this.pagination.limit;
                        const end = start + this.pagination.limit;
                        this.pagedLLMs = this.llms.slice(start, end);
                    }
                }
            },
            error: (err) => {
                console.error('Load LLMs error:', err);
            }
        });
    }

    changePage(page: number) {
        if (page >= 1 && page <= this.pagination.totalPages) {
            this.loadLLMs(page);
        }
    }

    get pages(): number[] {
        const pages = [];
        for (let i = 1; i <= this.pagination.totalPages; i++) {
            pages.push(i);
        }
        return pages;
    }

    addLLM() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedLLM = null;
        this.llmForm.reset({ isActive: true });
    }

    editLLM(llm: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedLLM = llm;
        this.llmForm.patchValue(llm);
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedLLM = null;
    }

    onSubmit() {
        if (this.llmForm.valid) {
            const formData = this.llmForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/llms/${this.selectedLLM.id}`, formData)
                : this.global.post<any>('/api/v1/llms', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'LLM updated successfully' : 'LLM created successfully');
                        this.loadLLMs();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(this.global.extractError(response));
                    }
                },
                error: (err) => {
                    console.error('Save LLM error:', err);
                    this.global.error(this.global.extractError(err));
                }
            });
        } else {
            this.markFormGroupTouched(this.llmForm);
        }
    }

    async deleteLLM(llm: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/llms/${llm.id}`,
            `Are you sure you want to delete "${llm.displayName}"?`
        );
        if (confirmed) {
            this.loadLLMs();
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
