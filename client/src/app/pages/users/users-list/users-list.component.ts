import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../../../services/user.service';
import { BackendRoleService } from '../../../services/backend-role.service';
import { AlertService } from '../../../services/alert.service';
import { AuthService } from '../../../services/auth.service';

import { PaginationComponent } from '../../../components/pagination/pagination.component';

@Component({
    selector: 'app-users',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, PaginationComponent],
    templateUrl: './users-list.component.html'
})
export class UsersComponent implements OnInit {
    private userService = inject(UserService);
    private backendRoleService = inject(BackendRoleService);
    private alertService = inject(AlertService);
    public authService = inject(AuthService);
    private fb = inject(FormBuilder);


    users: any[] = [];
    adminRoles: any[] = [];
    viewMode: 'list' | 'form' = 'list';
    isEditing = false;
    currentUserId: string | null = null;
    userForm: FormGroup;
    pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };


    constructor() {
        this.userForm = this.fb.group({
            name: ['', Validators.required],
            email: ['', [Validators.required, Validators.email]],
            password: ['', []], // Handled dynamically in openAdd/Edit
            phone: [''],
            backendRoleId: ['', Validators.required],
            isActive: [true]
        });
    }

    ngOnInit(): void {
        this.loadUsers();
        this.loadRoles();
    }

    loadRoles(): void {
        this.backendRoleService.getRoles(1, 100, undefined, true).subscribe({
            next: (res: any) => {
                if (res.success) {
                    this.adminRoles = res.data;
                }
            },
            error: (err: any) => this.alertService.error('Failed to load roles')
        });
    }

    loadUsers(page: number = 1): void {
        this.pagination.page = page;
        this.userService.getAdminUsers(page, this.pagination.limit).subscribe({
            next: (res: any) => {
                if (res.success) {
                    this.users = res.data.admins;
                    this.pagination.total = res.data.pagination.total;
                    this.pagination.totalPages = res.data.pagination.totalPages;
                }
            },
            error: (err: any) => this.alertService.error('Failed to load admin users')
        });
    }

    onPageChange(page: number): void {
        this.loadUsers(page);
    }


    openAddModal(): void {
        this.isEditing = false;
        this.currentUserId = null;
        this.userForm.reset({ isActive: true });
        this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
        this.userForm.get('password')?.updateValueAndValidity();
        this.viewMode = 'form';
    }

    openEditModal(user: any): void {
        this.isEditing = true;
        this.currentUserId = user.id;

        this.userForm.patchValue({
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            backendRoleId: user.backendRoleId || '',
            isActive: user.isActive ?? true
        });


        // Password is optional on edit
        this.userForm.get('password')?.setValidators([Validators.minLength(6)]);
        this.userForm.get('password')?.reset();
        this.userForm.get('password')?.updateValueAndValidity();

        this.viewMode = 'form';
    }

    cancel(): void {
        this.viewMode = 'list';
    }

    onSubmit(): void {
        if (this.userForm.invalid) return;

        const userData = { ...this.userForm.value };

        // If editing and password is empty, don't send it
        if (this.isEditing && !userData.password) {
            delete userData.password;
        }

        const action = this.isEditing && this.currentUserId
            ? this.userService.updateAdminUser(this.currentUserId, userData)
            : this.userService.createAdminUser(userData);

        action.subscribe({
            next: (res: any) => {
                if (res.success) {
                    this.alertService.success(`Admin user ${this.isEditing ? 'updated' : 'created'} successfully`);
                    this.loadUsers();
                    this.viewMode = 'list';
                }
            },
            error: (err: any) => {
                const errorMsg = err.error?.error || 'Operation failed';
                this.alertService.error(errorMsg);
            }
        });

    }

    deleteUser(id: string): void {
        if (confirm('Are you sure you want to delete this admin user?')) {
            this.userService.deleteAdminUser(id).subscribe({
                next: (res: any) => {
                    if (res.success) {
                        this.alertService.success('Admin user deleted');
                        this.loadUsers();
                    }
                },
                error: (err: any) => {
                    const errorMsg = err.error?.error || 'Failed to delete user';
                    this.alertService.error(errorMsg);
                }
            });
        }
    }


    getUserRoleName(user: any): string {
        return user.backendRole?.name || 'No Role';
    }

}
