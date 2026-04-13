import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-client-menu',
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './client-menu.component.html',
    styleUrl: './client-menu.component.css'
})
export class ClientMenuComponent implements OnInit {
    private global = inject(GlobalService);
    clientMenuForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedMenu: any = null;
    clientMenus: any[] = [];
    parentMenus: any[] = [];
    commonIcons: string[] = [
        'fas fa-tachometer-alt', 'fas fa-users', 'fas fa-robot', 'fas fa-cog',
        'fas fa-database', 'fas fa-chart-line', 'fas fa-envelope', 'fas fa-comments',
        'fas fa-project-diagram', 'fas fa-shield-alt', 'fas fa-key', 'fas fa-user-shield',
        'fas fa-file-alt', 'fas fa-folder-open', 'fas fa-bell', 'fas fa-question-circle',
        'fas fa-plug', 'fas fa-link', 'fas fa-network-wired', 'fas fa-code',
        'fas fa-microchip', 'fas fa-brain', 'fas fa-server', 'fas fa-hdd',
        'fas fa-at', 'fas fa-phone', 'fas fa-id-card', 'fas fa-briefcase'
    ];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.clientMenuForm = new FormGroup({
            name: new FormControl('', [Validators.required]),
            displayName: new FormControl('', [Validators.required]),
            route: new FormControl(''),
            icon: new FormControl(''),
            parentId: new FormControl(null),
            order: new FormControl(0, [Validators.required]),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        this.loadClientMenus();
    }

    loadClientMenus(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/client-menus?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    const raw = response.data;
                    const flat = Array.isArray(raw) ? raw : (raw?.data ?? raw?.items ?? []);
                    // Build tree for table: roots with children, so child rows (e.g. Team Invitations) always show
                    this.clientMenus = this.buildMenuTree(flat);
                    this.pagination.total = response.total ?? flat.length;
                    this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit) || 1;
                    this.parentMenus = flat.filter((m: any) => m.parentId == null || m.parentId === '');
                }
            },
            error: (err) => {
                console.error('Load client menus error:', err);
                this.global.error(err.error?.message || 'Failed to load client menus');
            }
        });
    }

    /** Build tree from flat list so parent + child rows display correctly in the table */
    private buildMenuTree(flat: any[]): any[] {
        const roots = flat.filter((m: any) => m.parentId == null || m.parentId === '').sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        return roots.map((root: any) => {
            const rootId = root.id;
            const fromFlat = flat.filter((m: any) => m.parentId != null && String(m.parentId) === String(rootId));
            const fromRelation = Array.isArray(root.children) ? root.children : [];
            const merged = [...fromFlat];
            fromRelation.forEach((c: any) => {
                if (c?.id && !merged.some((x: any) => x.id === c.id)) merged.push(c);
            });
            merged.sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
            return { ...root, children: merged };
        });
    }

    changePage(page: number) {
        if (page >= 1 && page <= this.pagination.totalPages) {
            this.loadClientMenus(page);
        }
    }

    get pages(): number[] {
        const pages = [];
        for (let i = 1; i <= this.pagination.totalPages; i++) {
            pages.push(i);
        }
        return pages;
    }

    addMenu() {
        this.viewMode = 'form';
        this.editMode = false;
        this.selectedMenu = null;
        this.clientMenuForm.reset({ isActive: true, order: 0, parentId: null });
    }

    editMenu(menu: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedMenu = menu;
        this.clientMenuForm.patchValue({
            ...menu,
            parentId: menu.parentId || null,
            icon: menu.icon || ''
        });
    }

    selectIcon(icon: string) {
        this.clientMenuForm.get('icon')?.setValue(icon);
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedMenu = null;
    }

    onSubmit() {
        if (this.clientMenuForm.valid) {
            const formData = this.clientMenuForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/client-menus/${this.selectedMenu.id}`, formData)
                : this.global.post<any>('/api/v1/client-menus', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Client menu updated successfully' : 'Client menu created successfully');
                        this.loadClientMenus();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(response.message || 'Failed to save client menu');
                    }
                },
                error: (err) => {
                    console.error('Save client menu error:', err);
                    this.global.error(err.error?.message || 'An error occurred while saving the client menu');
                }
            });
        } else {
            this.markFormGroupTouched(this.clientMenuForm);
        }
    }

    async deleteMenu(menu: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/client-menus/${menu.id}`,
            `Are you sure you want to delete "${menu.displayName}"?`
        );
        if (confirmed) {
            this.loadClientMenus();
        }
    }

    getParentName(parentId: string | null): string {
        if (!parentId) return '-';
        const parent = this.clientMenus.find(m => m.id === parentId);
        return parent ? parent.displayName : '-';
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
