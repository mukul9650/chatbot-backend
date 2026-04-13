import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-knowledge-type',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './knowledge-type.component.html',
    styleUrl: './knowledge-type.component.css'
})
export class KnowledgeTypeComponent implements OnInit {
    private global = inject(GlobalService);
    typeForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedType: any = null;
    types: any[] = [];
    pagedTypes: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.typeForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            slug: new FormControl('', [Validators.required]),
            icon: new FormControl('', [Validators.required]),
            description: new FormControl(''),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        this.loadTypes();
    }

    loadTypes(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/knowledge-masters?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    this.types = response.data;
                    this.pagination.total = response.total || response.data.length;
                    this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

                    const start = (page - 1) * this.pagination.limit;
                    const end = start + this.pagination.limit;
                    this.pagedTypes = this.types.slice(start, end);
                }
            },
            error: (err) => console.error('Load knowledge types error:', err)
        });
    }

    addType() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedType = null;
        this.typeForm.reset({ isActive: true });
    }

    editType(type: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedType = type;
        this.typeForm.patchValue(type);
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedType = null;
    }

    onSubmit() {
        if (this.typeForm.valid) {
            const formData = this.typeForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/knowledge-masters/${this.selectedType.id}`, formData)
                : this.global.post<any>('/api/v1/knowledge-masters', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Knowledge type updated successfully' : 'Knowledge type created successfully');
                        this.loadTypes();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(this.global.extractError(response));
                    }
                },
                error: (err) => this.global.error(this.global.extractError(err))
            });
        } else {
            this.markFormGroupTouched(this.typeForm);
        }
    }

    async deleteType(type: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/knowledge-masters/${type.id}`,
            `Are you sure you want to delete "${type.name}"?`
        );
        if (confirmed) {
            this.loadTypes();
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
