import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BackendRoleService, BackendRole, Permission } from '../../services/backend-role.service';
import { AlertService } from '../../services/alert.service';
import { AuthService } from '../../services/auth.service';
import { GlobalService } from '../../services/global.service';

import { PaginationComponent } from '../../components/pagination/pagination.component';

@Component({
    selector: 'app-backend-roles',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, PaginationComponent],
    templateUrl: './backend-roles.component.html',
    styleUrl: './backend-roles.component.css'
})
export class BackendRolesComponent implements OnInit {
    private backendRoleService = inject(BackendRoleService);
    private alertService = inject(AlertService);
    public authService = inject(AuthService);
    private fb = inject(FormBuilder);
    private global = inject(GlobalService);

    roles: BackendRole[] = [];
    permissions: Permission[] = [];
    menuHierarchy: any[] = [];
    modules: { name: string; displayName: string; isChild: boolean; parentName?: string; parentResource?: string }[] = [];
    viewMode: 'list' | 'form' = 'list';
    isEditing = false;
    pagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
    currentRoleId: string | null = null;
    roleForm: FormGroup;

    // Matrix structure: { [module]: { [action]: permissionId } }
    permissionMatrix: { [resource: string]: { [action: string]: string } } = {};

    constructor() {
        this.roleForm = this.fb.group({
            name: ['', Validators.required],
            description: [''],
            permissions: [[]]
        });
    }

    ngOnInit(): void {
        this.loadRoles();
        this.loadHierarchy();
    }

    loadRoles(page: number = 1): void {
        this.pagination.page = page;
        this.backendRoleService.getRoles(page, this.pagination.limit).subscribe({
            next: (res: any) => {
                if (res.success) {
                    this.roles = res.data.roles;
                    this.pagination.total = res.data.pagination.total;
                    this.pagination.totalPages = res.data.pagination.totalPages;
                }
            },
            error: (err: any) => this.alertService.error('Failed to load roles')
        });
    }

    onPageChange(page: number): void {
        this.loadRoles(page);
    }

    loadHierarchy(): void {
        this.backendRoleService.getMenuHierarchy().subscribe({
            next: (res) => {
                if (res.success) {
                    this.menuHierarchy = res.data;
                    this.loadPermissions();
                }
            },
            error: (err) => this.alertService.error('Failed to load menu hierarchy')
        });
    }

    loadPermissions(): void {
        this.backendRoleService.getPermissions().subscribe({
            next: (res) => {
                if (res.success) {
                    this.permissions = res.data;
                    this.organizePermissions();
                }
            },
            error: (err) => this.alertService.error('Failed to load permissions')
        });
    }

    private menuNameToResource(menuName: string): string {
        return menuName
            .replace(/-/g, '_')
            .replace(/([A-Z])/g, '_$1')
            .toLowerCase()
            .replace(/^_/, '');
    }

    organizePermissions(): void {
        this.permissionMatrix = {};
        const availableResources = new Set(this.permissions.map(p => p.resource));

        this.permissions.forEach(p => {
            if (!this.permissionMatrix[p.resource]) {
                this.permissionMatrix[p.resource] = {};
            }
            this.permissionMatrix[p.resource][p.action] = p.id;
        });

        const modulesList: { name: string; displayName: string; isChild: boolean; parentName?: string; parentResource?: string }[] = [];

        const processMenu = (menu: any, isChild = false, parentName?: string, parentResource?: string) => {
            const resource = this.menuNameToResource(menu.name);
            if (availableResources.has(resource)) {
                modulesList.push({
                    name: resource,
                    displayName: menu.displayName,
                    isChild,
                    parentName,
                    parentResource
                });
            } else if (menu.children && menu.children.length > 0) {
                // Parent menu with no direct permission, still add it as a header if it has children with permissions
                const hasPermittedChildren = menu.children.some((child: any) =>
                    availableResources.has(this.menuNameToResource(child.name))
                );

                if (hasPermittedChildren) {
                    modulesList.push({
                        name: resource,
                        displayName: menu.displayName,
                        isChild,
                        parentName,
                        parentResource
                    });
                }
            }

            if (menu.children && menu.children.length > 0) {
                menu.children.forEach((child: any) => processMenu(child, true, menu.displayName, resource));
            }
        };

        this.menuHierarchy.forEach(menu => processMenu(menu));

        // Add any permissions that are not in the menu hierarchy at the end
        const hierarchicalResources = new Set(modulesList.map(m => m.name));
        Array.from(availableResources)
            .filter(res => !hierarchicalResources.has(res))
            .sort()
            .forEach(res => {
                modulesList.push({
                    name: res,
                    displayName: res.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    isChild: false
                });
            });

        this.modules = modulesList;
    }

    openAddModal(): void {
        this.isEditing = false;
        this.currentRoleId = null;
        this.roleForm.reset();
        this.viewMode = 'form';
    }
    openEditModal(role: BackendRole): void {
        if (role.name === 'SUPER_ADMIN') {
            this.alertService.error('Super Admin role cannot be modified');
            return;
        }
        this.isEditing = true;
        this.currentRoleId = role.id;

        const assignedPermissionIds = role.backendRolePermissions?.map(rp => rp.permission.id) || [];

        this.roleForm.patchValue({
            name: role.name,
            description: role.description,
            permissions: assignedPermissionIds
        });

        this.viewMode = 'form';
    }

    cancel(): void {
        this.viewMode = 'list';
    }

    isPermissionSelected(permissionId: string): boolean {
        const selected = this.roleForm.get('permissions')?.value || [];
        return selected.includes(permissionId);
    }

    togglePermission(permissionId: string): void {
        if (!permissionId) return;

        const currentSelected = [...(this.roleForm.get('permissions')?.value || [])];
        const index = currentSelected.indexOf(permissionId);

        if (index > -1) {
            currentSelected.splice(index, 1);
        } else {
            currentSelected.push(permissionId);

            const permission = this.permissions.find(p => p.id === permissionId);
            if (permission) {
                // 1. Ensure local 'view' permission is selected for this resource
                if (permission.action !== 'view') {
                    const localViewPermId = this.permissionMatrix[permission.resource]?.['view'];
                    if (localViewPermId && !currentSelected.includes(localViewPermId)) {
                        currentSelected.push(localViewPermId);
                    }
                }

                // 2. Auto-select parent permission if this is a child module
                const module = this.modules.find(m => m.name === permission.resource);
                if (module && module.isChild && module.parentResource) {
                    // Mirror the action to parent, or fallback to 'view'
                    let parentActionToSelect = permission.action;
                    if (!['create', 'edit', 'delete', 'view'].includes(parentActionToSelect)) {
                        parentActionToSelect = 'view';
                    }

                    const parentPermId = this.permissionMatrix[module.parentResource]?.[parentActionToSelect]
                        || this.permissionMatrix[module.parentResource]?.['view'];

                    if (parentPermId && !currentSelected.includes(parentPermId)) {
                        currentSelected.push(parentPermId);
                    }

                    // Also ensure parent 'view' is selected if we selected a parent action like 'edit'
                    const parentViewId = this.permissionMatrix[module.parentResource]?.['view'];
                    if (parentViewId && !currentSelected.includes(parentViewId)) {
                        currentSelected.push(parentViewId);
                    }
                }
            }
        }

        this.roleForm.patchValue({ permissions: currentSelected });
    }

    isAllSelected(): boolean {
        const selected = this.roleForm.get('permissions')?.value || [];
        return this.permissions.length > 0 && selected.length === this.permissions.length;
    }

    toggleAllPermissions(): void {
        const currentSelected = this.roleForm.get('permissions')?.value || [];
        if (this.isAllSelected()) {
            this.roleForm.patchValue({ permissions: [] });
        } else {
            const allIds = this.permissions.map(p => p.id);
            this.roleForm.patchValue({ permissions: allIds });
        }
    }

    onSubmit(): void {
        if (this.roleForm.invalid) return;

        const roleData = {
            ...this.roleForm.value
        };

        const action = this.isEditing && this.currentRoleId
            ? this.backendRoleService.updateRole(this.currentRoleId, roleData)
            : this.backendRoleService.createRole(roleData);

        action.subscribe({
            next: (res) => {
                if (res.success) {
                    this.alertService.success(`Backend role ${this.isEditing ? 'updated' : 'created'} successfully`);
                    this.loadRoles();
                    this.viewMode = 'list';
                } else {
                    this.alertService.error(this.global.extractError(res));
                }
            },
            error: (err) => this.alertService.error(this.global.extractError(err))
        });
    }

    deleteRole(id: string): void {
        if (confirm('Are you sure you want to delete this backend role?')) {
            this.backendRoleService.deleteRole(id).subscribe({
                next: (res) => {
                    if (res.success) {
                        this.alertService.success('Backend role deleted');
                        this.loadRoles();
                    } else {
                        this.alertService.error(this.global.extractError(res));
                    }
                },
                error: (err) => this.alertService.error(this.global.extractError(err))
            });
        }
    }
}
