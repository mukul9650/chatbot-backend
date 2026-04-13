import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { EmailTemplate, EmailTemplateService } from '../../services/email-template.service';
import { GlobalService } from '../../services/global.service';

import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-email-templates',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, PaginationComponent],
    templateUrl: './email-templates.component.html',
    styleUrl: './email-templates.component.css'
})
export class EmailTemplatesComponent implements OnInit {
    private templateService = inject(EmailTemplateService);
    private global = inject(GlobalService);

    templates: EmailTemplate[] = [];
    /** Example variable name for placeholder text in the template form */
    tenantName = '{{tenantName}}';
    /** Variables shown in the sidebar; drag into subject or body to use */
    readonly commonVariableNames = [
        'inviteLink', 'tenantName', 'inviterName', 'userEmail', 'userName',
        'companyName', 'expiresAt', 'roleName', 'loginUrl', 'supportEmail',
        'planStartDate', 'planEndDate', 'daysLeft', 'planName', 'recipientName',
        'resetLink', 'renewalUrl', 'updatePaymentUrl', 'trialEndDate', 'upgradeUrl', 'expiryDays'
    ];
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedTemplate: EmailTemplate | null = null;
    templateForm: FormGroup;
    isLoading = false;
    submitting = false;
    pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };

    constructor() {
        this.templateForm = new FormGroup({
            key: new FormControl('', [Validators.required]),
            name: new FormControl('', [Validators.required]),
            description: new FormControl(''),
            subject: new FormControl('', [Validators.required]),
            bodyHtml: new FormControl('', [Validators.required]),
            bodyText: new FormControl(''),
            isActive: new FormControl(true)
        });
    }

    ngOnInit(): void {
        this.loadTemplates();
    }

    loadTemplates(page: number = 1): void {
        this.isLoading = true;
        this.pagination.page = page;
        this.templateService.list(page, this.pagination.limit).subscribe({
            next: (res) => {
                if (res.success && res.data?.items) {
                    this.templates = res.data.items;
                    this.pagination.total = res.data.total;
                    this.pagination.totalPages = Math.ceil(res.data.total / res.data.limit);
                }
                this.isLoading = false;
            },
            error: (err) => {
                this.global.error(err.error?.error || err.error?.message || 'Failed to load templates');
                this.isLoading = false;
            }
        });
    }

    onPageChange(page: number): void {
        this.loadTemplates(page);
    }

    addTemplate(): void {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedTemplate = null;
        this.templateForm.reset({
            key: '',
            name: '',
            description: '',
            subject: '',
            bodyHtml: '',
            bodyText: '',
            isActive: true
        });
        this.templateForm.get('key')?.enable();
    }

    editTemplate(template: EmailTemplate): void {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedTemplate = template;
        this.templateForm.patchValue({
            key: template.key,
            name: template.name,
            description: template.description || '',
            subject: template.subject,
            bodyHtml: template.bodyHtml,
            bodyText: template.bodyText || '',
            isActive: template.isActive
        });
        this.templateForm.get('key')?.disable();
    }

    cancel(): void {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedTemplate = null;
        this.templateForm.get('key')?.enable();
    }

    /** Variable names shown in the sidebar (drag into body to use). */
    get variableNamesList(): string[] {
        return [...this.commonVariableNames].sort();
    }

    /** Format as placeholder for drag data. */
    variablePlaceholder(name: string): string {
        return `{{${name}}}`;
    }

    onVariableDragStart(event: DragEvent, variableName: string): void {
        if (event.dataTransfer) {
            event.dataTransfer.setData('text/plain', this.variablePlaceholder(variableName));
            event.dataTransfer.effectAllowed = 'copy';
        }
    }

    dragOverControl: 'subject' | 'bodyHtml' | 'bodyText' | null = null;

    onDragOver(event: DragEvent, controlName?: 'subject' | 'bodyHtml' | 'bodyText'): void {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
        if (controlName) this.dragOverControl = controlName;
    }

    onDragLeave(event: DragEvent, controlName: 'subject' | 'bodyHtml' | 'bodyText'): void {
        event.preventDefault();
        this.dragOverControl = null;
    }

    /** Insert dropped variable text at cursor in the given form control. */
    onDrop(event: DragEvent, controlName: 'subject' | 'bodyHtml' | 'bodyText'): void {
        event.preventDefault();
        this.dragOverControl = null;
        const text = event.dataTransfer?.getData('text/plain');
        if (!text) return;
        const el = event.target as HTMLInputElement | HTMLTextAreaElement;
        if (!el || (el.tagName !== 'TEXTAREA' && el.tagName !== 'INPUT')) return;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const current = this.templateForm.get(controlName)?.value ?? '';
        const newValue = current.slice(0, start) + text + current.slice(end);
        this.templateForm.get(controlName)?.setValue(newValue);
        this.templateForm.get(controlName)?.markAsDirty();
        const newCursor = start + text.length;
        el.focus();
        setTimeout(() => {
            el.setSelectionRange(newCursor, newCursor);
        }, 0);
    }

    onSubmit(): void {
        if (this.templateForm.invalid) {
            this.templateForm.markAllAsTouched();
            return;
        }
        const raw = this.templateForm.getRawValue();
        const variableNames = this.commonVariableNames;

        if (this.editMode && this.selectedTemplate) {
            this.submitting = true;
            this.templateService.update(this.selectedTemplate.id, {
                name: raw.name,
                description: raw.description || null,
                subject: raw.subject,
                bodyHtml: raw.bodyHtml,
                bodyText: raw.bodyText || null,
                variableNames,
                isActive: raw.isActive
            }).subscribe({
                next: (res) => {
                    this.submitting = false;
                    if (res.success) {
                        this.global.success('Template updated successfully');
                        this.loadTemplates();
                        this.cancel();
                    } else {
                        this.global.error((res as { message?: string }).message || 'Update failed');
                    }
                },
                error: (err) => {
                    this.submitting = false;
                    this.global.error(err.error?.error || err.error?.message || 'Failed to update template');
                }
            });
        } else {
            this.submitting = true;
            this.templateService.create({
                key: raw.key,
                name: raw.name,
                description: raw.description || null,
                subject: raw.subject,
                bodyHtml: raw.bodyHtml,
                bodyText: raw.bodyText || null,
                variableNames,
                isActive: raw.isActive
            }).subscribe({
                next: (res) => {
                    this.submitting = false;
                    if (res.success) {
                        this.global.success('Template created successfully');
                        this.loadTemplates();
                        this.cancel();
                    } else {
                        this.global.error((res as { message?: string }).message || 'Create failed');
                    }
                },
                error: (err) => {
                    this.submitting = false;
                    this.global.error(err.error?.error || err.error?.message || 'Failed to create template');
                }
            });
        }
    }
}
