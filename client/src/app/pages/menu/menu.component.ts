import { Component, inject, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-menu',
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './menu.component.html',
    styleUrl: './menu.component.css'
})
export class MenuComponent implements OnInit {
    private global = inject(GlobalService);
    menuForm: FormGroup;
    viewMode: 'list' | 'form' = 'list';
    editMode = false;
    selectedMenu: any = null;
    menus: any[] = [];
    parentMenus: any[] = [];

    // Pagination
    pagination = {
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    };

    constructor() {
        this.menuForm = new FormGroup({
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
        this.loadMenus();
    }

    loadMenus(page: number = 1) {
        this.pagination.page = page;
        this.global.get<any>(`/api/v1/menus?page=${page}&limit=${this.pagination.limit}`).subscribe({
            next: (response) => {
                if (response.success) {
                    this.menus = response.data;
                    this.pagination.total = response.total || response.data.length;
                    this.pagination.totalPages = Math.ceil(this.pagination.total / this.pagination.limit);
                    // Filter parent menus (menus without a parent)
                    this.parentMenus = response.data.filter((m: any) => !m.parentId);
                }
            },
            error: (err) => {
                console.error('Load menus error:', err);
            }
        });
    }

    changePage(page: number) {
        if (page >= 1 && page <= this.pagination.totalPages) {
            this.loadMenus(page);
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
        this.menuForm.reset({ isActive: true, order: 0, parentId: null });
    }

    editMenu(menu: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.selectedMenu = menu;
        this.menuForm.patchValue({
            ...menu,
            parentId: menu.parentId || null
        });
    }

    cancel() {
        this.viewMode = 'list';
        this.editMode = false;
        this.selectedMenu = null;
    }

    onSubmit() {
        if (this.menuForm.valid) {
            const formData = this.menuForm.value;
            const request = this.editMode
                ? this.global.put<any>(`/api/v1/menus/${this.selectedMenu.id}`, formData)
                : this.global.post<any>('/api/v1/menus', formData);

            request.subscribe({
                next: (response) => {
                    if (response.success) {
                        this.global.success(this.editMode ? 'Menu updated successfully' : 'Menu created successfully');
                        this.loadMenus();
                        this.viewMode = 'list';
                    } else {
                        this.global.error(response.message || 'Failed to save menu');
                    }
                },
                error: (err) => {
                    console.error('Save menu error:', err);
                    this.global.error(err.error?.message || 'An error occurred while saving the menu');
                }
            });
        } else {
            this.markFormGroupTouched(this.menuForm);
        }
    }

    async deleteMenu(menu: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/menus/${menu.id}`,
            `Are you sure you want to delete "${menu.displayName}"?`
        );
        if (confirmed) {
            this.loadMenus();
        }
    }

    getParentName(parentId: string | null): string {
        if (!parentId) return '-';
        const parent = this.menus.find(m => m.id === parentId);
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
