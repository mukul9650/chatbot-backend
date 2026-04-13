import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-personality',
    standalone: true,
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './personality.component.html',
    styleUrl: './personality.component.css'
})
export class PersonalityComponent implements OnInit {
    private global = inject(GlobalService);
    personalityForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedPersonality: any = null;
    personalities: any[] = [];
    pagedPersonalities: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.personalityForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            slug: new FormControl('', [Validators.required]),
            description: new FormControl(''),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        this.loadPersonalities();
    }

    loadPersonalities(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/agent-personalities?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    this.personalities = response.data;
                    this.pagination.total = response.total || response.data.length;
                    this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);

                    const start = (page - 1) * this.pagination.limit;
                    const end = start + this.pagination.limit;
                    this.pagedPersonalities = this.personalities.slice(start, end);
                }
            },
            error: (err) => console.error('Load personalities error:', err)
        });
    }

    addPersonality() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedPersonality = null;
        this.personalityForm.reset({ isActive: true });
    }

    editPersonality(personality: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedPersonality = personality;
        this.personalityForm.patchValue(personality);
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedPersonality = null;
    }

    onSubmit() {
        if (this.personalityForm.valid) {
            const formData = this.personalityForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/agent-personalities/${this.selectedPersonality.id}`, formData)
                : this.global.post<any>('/api/v1/agent-personalities', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Personality updated successfully' : 'Personality created successfully');
                        this.loadPersonalities();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(this.global.extractError(response));
                    }
                },
                error: (err) => this.global.error(this.global.extractError(err))
            });
        } else {
            this.markFormGroupTouched(this.personalityForm);
        }
    }

    async deletePersonality(personality: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/agent-personalities/${personality.id}`,
            `Are you sure you want to delete "${personality.name}"?`
        );
        if (confirmed) {
            this.loadPersonalities();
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
