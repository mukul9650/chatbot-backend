import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RoleService, Role, Permission } from '../../services/role.service';
import { AlertService } from '../../services/alert.service';

@Component({
    selector: 'app-roles',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule],
    templateUrl: './roles.component.html'
})
export class RolesComponent implements OnInit {
    private roleService = inject(RoleService);
    private alertService = inject(AlertService);
    private fb = inject(FormBuilder);

    roles: Role[] = [];
    permissions: Permission[] = [];
    menuHierarchy: any[] = [];
    modules: { name: string; displayName: string; isChild: boolean; parentName?: string; parentResource?: string }[] = [];
    viewMode: 'list' | 'form' = 'list';
    isEditing = false;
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

    loadRoles(): void {
        this.roleService.getRoles().subscribe({
            next: (res) => {
                if (res.success) this.roles = res.data;
            },
            error: (err) => this.alertService.error('Failed to load roles')
        });
    }

    loadHierarchy(): void {
        this.roleService.getClientMenuHierarchy().subscribe({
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
        this.roleService.getPermissions().subscribe({
            next: (res) => {
                if (res.success) {
                    this.permissions = res.data;
                    this.organizePermissions();
                }
            },
            error: (err) => this.alertService.error('Failed to load permissions')
        });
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
            const resource = menu.name; // For client menus, name usually matches resource

            if (availableResources.has(resource)) {
                modulesList.push({
                    name: resource,
                    displayName: menu.displayName,
                    isChild,
                    parentName,
                    parentResource
                });
            } else if (menu.children && menu.children.length > 0) {
                // Parent menu with no direct permission, check children
                const hasPermittedChildren = menu.children.some((child: any) =>
                    availableResources.has(child.name)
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

    openEditModal(role: Role): void {
        this.isEditing = true;
        this.currentRoleId = role.id;

        const assignedPermissionIds = role.rolePermissions?.map(rp => rp.permission.id) || [];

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
                // 1. Ensure local 'read' permission is selected for this resource
                if (permission.action !== 'read') {
                    const localReadPermId = this.permissionMatrix[permission.resource]?.['read'];
                    if (localReadPermId && !currentSelected.includes(localReadPermId)) {
                        currentSelected.push(localReadPermId);
                    }
                }

                // 2. Auto-select parent permission if this is a child module
                const module = this.modules.find(m => m.name === permission.resource);
                if (module && module.isChild && module.parentResource) {
                    // Mirror the action to parent, or fallback to 'read'
                    let parentActionToSelect = permission.action;
                    if (!['create', 'read', 'update', 'delete'].includes(parentActionToSelect)) {
                        parentActionToSelect = 'read';
                    }

                    const parentPermId = this.permissionMatrix[module.parentResource]?.[parentActionToSelect]
                        || this.permissionMatrix[module.parentResource]?.['read'];

                    if (parentPermId && !currentSelected.includes(parentPermId)) {
                        currentSelected.push(parentPermId);
                    }

                    // Also ensure parent 'read' is selected if we selected a parent action like 'update'
                    const parentReadId = this.permissionMatrix[module.parentResource]?.['read'];
                    if (parentReadId && !currentSelected.includes(parentReadId)) {
                        currentSelected.push(parentReadId);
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
            ? this.roleService.updateRole(this.currentRoleId, roleData)
            : this.roleService.createRole(roleData);

        action.subscribe({
            next: (res) => {
                if (res.success) {
                    this.alertService.success(`Role ${this.isEditing ? 'updated' : 'created'} successfully`);
                    this.loadRoles();
                    this.viewMode = 'list';
                }
            },
            error: (err) => this.alertService.error('Operation failed')
        });
    }

    deleteRole(id: string): void {
        if (confirm('Are you sure you want to delete this role?')) {
            this.roleService.deleteRole(id).subscribe({
                next: (res) => {
                    if (res.success) {
                        this.alertService.success('Role deleted');
                        this.loadRoles();
                    }
                }
            });
        }
    }
}
