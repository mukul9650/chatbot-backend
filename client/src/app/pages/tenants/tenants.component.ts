import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { ReactiveFormsModule, FormGroup, FormControl, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { GlobalService } from '../../services/global.service';
import { PaginationComponent } from '../../components/pagination/pagination.component';
import { AuthService } from '../../services/auth.service';

interface ApiResponse<T = any> {
    success: boolean;
    message?: string;
    data?: T;
    error?: string;
}

@Component({
    selector: 'app-tenants',
    imports: [ReactiveFormsModule, CommonModule, PaginationComponent],
    templateUrl: './tenants.component.html',
    styleUrl: './tenants.component.css'
})
export class TenantsComponent implements OnInit {
    private global = inject(GlobalService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    public authService = inject(AuthService);
    tenantForm: FormGroup;
    viewMode: 'list' | 'form' | 'details' = 'list';
    editMode: boolean = false;
    editingTenantId: number | null = null;
    activeTab: string = 'users';
    selectedTenant: any = null;
    showUserModal: boolean = false;
    showRoleModal: boolean = false;
    showInviteUserModal: boolean = false;
    showPlanConfirmationModal: boolean = false;
    showCustomPlanModal: boolean = false;
    showSubscriptionModal: boolean = false;
    showSuspendModal: boolean = false;
    showCancelModal: boolean = false;
    userEditMode: boolean = false;
    roleEditMode: boolean = false;
    selectedPlan: any = null;
    editingUser: any = null;
    editingRole: any = null;
    subscriptionHistory: any[] = [];
    usageStats: any = null;
    userForm: FormGroup;
    roleForm: FormGroup;
    inviteForm: FormGroup;
    customPlanForm: FormGroup;

    // Tenants list
    tenants: any[] = [];
    /** URL ?status=active|inactive — drives list filter (drill-down from dashboard) */
    tenantStatusFilter: 'all' | 'active' | 'inactive' = 'all';

    // Data for tabs
    tenantUsers: any[] = [];
    subscription: any = null;
    plans: any[] = [];
    roles: any[] = [];
    dropdownRoles: any[] = [];
    invitations: any[] = [];
    auditLogs: any[] = [];

    // Pagination state
    tenantsPagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
    usersPagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
    rolesPagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
    invitationsPagination = { page: 1, limit: 10, total: 0, totalPages: 0 };
    auditLogsPagination = { page: 1, limit: 10, total: 0, totalPages: 0 };

    constructor() {
        this.tenantForm = new FormGroup({
            email: new FormControl('', [Validators.required, Validators.email]),
            password: new FormControl('', Validators.required),
            name: new FormControl('', Validators.required),
            tenantName: new FormControl('', Validators.required),
            tenantSlug: new FormControl('', Validators.required),
            // Organization Contact Fields (Mandatory)
            contactEmail: new FormControl('', [Validators.required, Validators.email]),
            phone: new FormControl('', [Validators.required, Validators.minLength(10), Validators.maxLength(16)]),
            address: new FormControl('', Validators.required),
            // Billing Fields (Mandatory)
            billingEmail: new FormControl('', [Validators.required, Validators.email]),
            billingAddress: new FormControl('', Validators.required),
            taxId: new FormControl('', [this.taxIdValidator]) // Optional
        });

        this.userForm = new FormGroup({
            userName: new FormControl('', Validators.required),
            userEmail: new FormControl('', [Validators.required, Validators.email]),
            userPassword: new FormControl('', Validators.required),
            userRole: new FormControl('', Validators.required),
            isActive: new FormControl(true)
        });

        this.roleForm = new FormGroup({
            roleName: new FormControl('', Validators.required),
            roleDescription: new FormControl('')
        });

        this.inviteForm = new FormGroup({
            inviteEmail: new FormControl('', [Validators.required, Validators.email]),
            inviteRole: new FormControl('', Validators.required)
        });

        this.customPlanForm = new FormGroup({
            name: new FormControl('', Validators.required),
            displayName: new FormControl('', Validators.required),
            price: new FormControl(0, [Validators.required, Validators.min(0)]),
            yearlyPrice: new FormControl(0, [Validators.min(0)]),
            maxUsers: new FormControl(-1, Validators.required),
            maxConversationsPerMonth: new FormControl(-1, Validators.required),
            maxMessagesPerConversation: new FormControl(-1, Validators.required),
            maxStorage: new FormControl(-1, Validators.required),
            maxDocuments: new FormControl(-1, Validators.required),
            maxApiCallsPerMonth: new FormControl(-1, Validators.required),
            isPublic: new FormControl(false),
            isActive: new FormControl(true)
        });
    }

    ngOnInit() {
        const snap = this.route.snapshot.queryParamMap;
        const openId = snap.get('open');
        if (openId) {
            this.viewDetails({ id: openId }, null);
            void this.router.navigate(['/tenants'], { replaceUrl: true });
        } else {
            this.applyTenantStatusFromParams(snap);
            this.loadTenants();
        }
        this.loadGlobalPlans();
        this.route.queryParamMap.subscribe((params) => {
            const oid = params.get('open');
            if (oid) {
                this.viewDetails({ id: oid }, null);
                void this.router.navigate(['/tenants'], { replaceUrl: true });
                return;
            }
            const prev = this.tenantStatusFilter;
            this.applyTenantStatusFromParams(params);
            if (this.viewMode === 'list' && prev !== this.tenantStatusFilter) {
                this.loadTenants(1);
            }
        });
    }

    private applyTenantStatusFromParams(params: ParamMap): void {
        const st = params.get('status');
        this.tenantStatusFilter = st === 'active' || st === 'inactive' ? st : 'all';
    }

    clearTenantStatusFilter(): void {
        void this.router.navigate(['/tenants'], { queryParams: {} });
    }

    tenantFilterBannerText(): string {
        if (this.tenantStatusFilter === 'active') {
            return 'Showing active tenants only';
        }
        if (this.tenantStatusFilter === 'inactive') {
            return 'Showing inactive tenants only';
        }
        return '';
    }

    loadGlobalPlans(tenantId?: string) {
        let url = '/api/v1/plans';
        if (tenantId) {
            url += `?tenantId=${tenantId}`;
        }
        this.global.get<any>(url).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.plans = response.data.map((p: any) => ({
                        ...p,
                        current: false
                    }));

                    // If we have a subscription, update current status
                    if (this.subscription) {
                        this.plans.forEach(p => p.current = p.displayName === this.subscription.displayName);
                    }
                }
            },
            error: (err: any) => {
                console.error('Load plans error:', err);
            }
        });
    }

    getPlanFeatures(plan: any): string[] {
        const features: string[] = [];
        if (plan.maxUsers === -1) features.push('Unlimited Users');
        else if (plan.maxUsers > 0) features.push(`${plan.maxUsers} Users`);

        if (plan.maxStorage === -1) features.push('Unlimited Storage');
        else if (plan.maxStorage > 0) features.push(`${plan.maxStorage} MB Storage`);

        if (plan.apiAccess) features.push('API Access');
        if (plan.webhooks) features.push('Webhooks');
        if (plan.sso) features.push('SSO Support');
        if (plan.customDomain) features.push('Custom Domain');

        if (plan.allowedAiModels && plan.allowedAiModels.length > 0) {
            features.push(`AI Models: ${plan.allowedAiModels.join(', ')}`);
        }

        return features;
    }

    loadTenants(page: number = 1) {
        this.tenantsPagination.page = page;
        let url = `/api/v1/tenants?page=${page}&limit=${this.tenantsPagination.limit}`;
        if (this.tenantStatusFilter === 'active') {
            url += '&status=active';
        } else if (this.tenantStatusFilter === 'inactive') {
            url += '&status=inactive';
        }
        this.global.get<any>(url).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.tenants = response.data.tenants.map((t: any) => {
                        const owner = t.tenantUsers?.[0];
                        return {
                            id: t.id,
                            name: owner?.name || t.name,
                            email: owner?.email || '',
                            tenantName: t.name,
                            tenantSlug: t.slug,
                            status: t.isActive ? 'Active' : 'Inactive',
                            plan: t.subscriptions?.[0]?.plan?.displayName || 'Free',
                            createdDate: t.createdAt ? new Date(t.createdAt).toISOString().split('T')[0] : ''
                        };
                    });
                    this.tenantsPagination.total = response.data.pagination.total;
                    this.tenantsPagination.totalPages = response.data.pagination.totalPages;
                }
            },
            error: (err: any) => {
                console.error('Load tenants error:', err);
            }
        });
    }

    onTenantNameChange() {
        const tenantName = this.tenantForm.get('tenantName')?.value || '';
        const slug = tenantName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
        this.tenantForm.get('tenantSlug')?.setValue(slug);
    }

    addTenant() {
        this.viewMode = 'form';
        this.editMode = false;
        this.editingTenantId = null;
        this.tenantForm.reset();
    }

    editTenant(tenant: any) {
        this.viewMode = 'form';
        this.editMode = true;
        this.editingTenantId = tenant.id;

        // Call getById API to get latest data
        this.global.get<any>(`/api/v1/tenants/${tenant.id}`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    const tenantData = response.data;
                    const owner = tenantData.tenantUsers?.[0];

                    // Extract settings from tenant data
                    const settings = tenantData.settings || {};
                    const billing = settings.billing || {};

                    // Patch form with tenant and owner data
                    this.tenantForm.patchValue({
                        name: owner?.name || '',
                        email: owner?.email || '',
                        tenantName: tenantData.name,
                        tenantSlug: tenantData.slug,
                        contactEmail: settings.contactEmail || '',
                        phone: settings.phone || '',
                        address: settings.address || '',
                        billingEmail: billing.billingEmail || '',
                        billingAddress: billing.billingAddress || '',
                        taxId: billing.taxId || ''
                    });

                    this.tenantForm.get('password')?.clearValidators();
                    this.tenantForm.get('password')?.updateValueAndValidity();
                } else {
                    this.global.error(response.message || 'Failed to fetch tenant details');
                }
            },
            error: (err: any) => {
                console.error('Fetch error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while fetching tenant details');
            }
        });
    }

    viewDetails(tenant: any, tab: string | null = null) {
        this.viewMode = 'details';
        if (tab) {
            this.activeTab = tab;
        }

        // Fetch full tenant data for tabs
        this.global.get<any>(`/api/v1/tenants/${tenant.id}`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    const data = response.data;
                    this.selectedTenant = {
                        ...data,
                        tenantName: data.name,
                        tenantSlug: data.slug,
                        owner: data.tenantUsers?.[0]?.name || 'N/A',
                        email: data.tenantUsers?.[0]?.email || 'N/A',
                        status: data.isActive ? 'Active' : 'Inactive',
                        plan: data.subscriptions?.[0]?.plan?.displayName || 'Free',
                        createdDate: data.createdAt ? new Date(data.createdAt).toISOString().split('T')[0] : ''
                    };

                    // Map Subscription
                    const sub = data.subscriptions?.[0];
                    console.log('📊 Subscription data from tenant API:', sub);
                    
                    if (sub) {
                        this.subscription = {
                            planName: sub.plan.displayName,
                            displayName: sub.plan.displayName,
                            description: sub.plan.description,
                            price: `$${sub.plan.price}`,
                            interval: sub.plan.interval,
                            status: sub.status,
                            maxUsers: sub.plan.maxUsers,
                            maxStorage: sub.plan.maxStorage,
                            billingStart: sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toISOString().split('T')[0] : '',
                            billingEnd: sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toISOString().split('T')[0] : '',
                            trialEnd: sub.trialEndsAt ? new Date(sub.trialEndsAt).toISOString().split('T')[0] : null,
                            stripeCustomerId: sub.stripeCustomerId,
                            stripeSubscriptionId: sub.stripeSubscriptionId,
                            razorpayCustomerId: sub.razorpayCustomerId,
                            razorpaySubscriptionId: sub.razorpaySubscriptionId
                        };

                        console.log('✅ Subscription mapped:', this.subscription);
                        
                        // Update plans current status
                        this.plans.forEach(p => p.current = p.name === sub.plan.name);
                    } else {
                        console.warn('⚠️ No subscription found in tenant data');
                        
                        // No subscription exists - show placeholder
                        this.subscription = {
                            planName: 'No Subscription',
                            displayName: 'No Active Subscription',
                            description: 'This tenant does not have an active subscription. Create one to enable access.',
                            price: '$0',
                            interval: 'N/A',
                            status: 'EXPIRED',
                            maxUsers: 0,
                            maxStorage: 0,
                            billingStart: '',
                            billingEnd: '',
                            trialEnd: null,
                            stripeCustomerId: null,
                            stripeSubscriptionId: null,
                            razorpayCustomerId: null,
                            razorpaySubscriptionId: null
                        };
                        this.plans.forEach(p => p.current = false);
                    }

                    // Load plans for this tenant (global + custom)
                    this.loadGlobalPlans(data.id);

                    // Load roles for dropdowns
                    this.loadDropdownRoles();

                    // Initial load for sub-lists
                    this.loadTabContent(this.activeTab);
                }
            },
            error: (err: any) => {
                console.error('Fetch details error:', err);
                this.global.error('Failed to fetch tenant details');
            }
        });
    }

    loadDropdownRoles() {
        if (!this.selectedTenant) return;
        // Load all roles (limit 100) for dropdowns
        this.global.get<any>(`/api/v1/tenants/${this.selectedTenant.id}/roles?page=1&limit=100`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.dropdownRoles = response.data.roles.map((r: any) => ({
                        id: r.id,
                        name: r.name
                    }));
                }
            }
        });
    }

    loadTabContent(tab: string, page: number = 1) {
        if (!this.selectedTenant) return;

        switch (tab) {
            case 'users':
                this.loadUsers(page);
                break;
            case 'subscription':
                this.loadSubscriptionDetails();
                break;
            case 'roles':
                this.loadRoles(page);
                break;
            case 'invitations':
                this.loadInvitations(page);
                break;
            case 'audit logs':
                this.loadAuditLogs(page);
                break;
        }
    }

    loadUsers(page: number = 1) {
        this.usersPagination.page = page;
        this.global.get<any>(`/api/v1/tenants/${this.selectedTenant.id}/users?page=${page}&limit=${this.usersPagination.limit}`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.tenantUsers = response.data.users.map((tu: any) => ({
                        id: tu.id,
                        name: tu.name,
                        email: tu.email,
                        roleId: tu.userRoles?.[0]?.roleId || '',
                        roles: tu.userRoles?.map((ur: any) => ur.role.name) || ['User'],
                        joinedDate: tu.joinedAt ? new Date(tu.joinedAt).toISOString().split('T')[0] : '',
                        status: tu.isActive ? 'Active' : 'Inactive'
                    }));
                    this.usersPagination.total = response.data.pagination.total;
                    this.usersPagination.totalPages = response.data.pagination.totalPages;
                }
            }
        });
    }

    loadRoles(page: number = 1) {
        this.rolesPagination.page = page;
        this.global.get<any>(`/api/v1/tenants/${this.selectedTenant.id}/roles?page=${page}&limit=${this.rolesPagination.limit}`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.roles = response.data.roles.map((r: any) => ({
                        id: r.id,
                        name: r.name,
                        permissions: r.description || 'N/A',
                        description: r.description || '',
                        usersCount: r._count?.userRoles || 0
                    }));
                    this.rolesPagination.total = response.data.pagination.total;
                    this.rolesPagination.totalPages = response.data.pagination.totalPages;
                }
            }
        });
    }

    loadInvitations(page: number = 1) {
        this.invitationsPagination.page = page;
        this.global.get<any>(`/api/v1/tenants/${this.selectedTenant.id}/invitations?page=${page}&limit=${this.invitationsPagination.limit}`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.invitations = response.data.invitations.map((i: any) => ({
                        id: i.id,
                        email: i.email,
                        role: i.role?.name || 'N/A',
                        status: i.status,
                        sentDate: i.createdAt ? new Date(i.createdAt).toISOString().split('T')[0] : ''
                    }));
                    this.invitationsPagination.total = response.data.pagination.total;
                    this.invitationsPagination.totalPages = response.data.pagination.totalPages;
                }
            }
        });
    }

    loadAuditLogs(page: number = 1) {
        this.auditLogsPagination.page = page;
        this.global.get<any>(`/api/v1/tenants/${this.selectedTenant.id}/audit-logs?page=${page}&limit=${this.auditLogsPagination.limit}`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.auditLogs = response.data.auditLogs.map((al: any) => ({
                        action: al.action,
                        user: al.tenantUser?.name || 'System',
                        date: al.createdAt ? new Date(al.createdAt).toLocaleString() : '',
                        details: al.resource + ' ' + (al.resourceId || '')
                    }));
                    this.auditLogsPagination.total = response.data.pagination.total;
                    this.auditLogsPagination.totalPages = response.data.pagination.totalPages;
                }
            }
        });
    }

    setActiveTab(tab: string) {
        this.activeTab = tab;
        this.loadTabContent(tab);
    }

    openUserModal(user: any = null) {
        this.showUserModal = true;
        this.editingUser = user;
        this.userEditMode = !!user;

        if (user) {
            this.userForm.patchValue({
                userName: user.name,
                userEmail: user.email,
                userRole: user.roleId,
                isActive: user.status === 'Active'
            });
            this.userForm.get('userPassword')?.clearValidators();
        } else {
            this.userForm.reset({ isActive: true });
            this.userForm.get('userPassword')?.setValidators([Validators.required, Validators.minLength(6)]);
            if (this.roles.length > 0) {
                this.userForm.patchValue({ userRole: this.roles[0].id });
            }
        }
        this.userForm.get('userPassword')?.updateValueAndValidity();
    }


    closeUserModal() {
        this.showUserModal = false;
        this.editingUser = null;
        this.userEditMode = false;
        this.userForm.reset();
    }

    onUserSubmit() {
        if (this.userForm.valid && this.selectedTenant) {
            const formData = this.userForm.value;

            if (this.userEditMode && this.editingUser) {
                // Update User (tenantId now comes from JWT, not URL)
                const payload: any = {
                    name: formData.userName,
                    email: formData.userEmail,
                    roleId: formData.userRole,
                    isActive: formData.isActive,
                    tenantId: this.selectedTenant.id
                };

                // Only include password if it's been changed
                if (formData.userPassword && formData.userPassword.trim() !== '') {
                    payload.password = formData.userPassword;
                }

                this.global.put<any>(`/api/v1/users/${this.editingUser.id}`, payload).subscribe({
                    next: (response: ApiResponse) => {
                        if (response.success) {
                            this.global.success('User updated successfully');
                            this.closeUserModal();
                            this.viewDetails(this.selectedTenant, this.activeTab);
                        } else {
                            this.global.error(response.message || 'Failed to update user');
                        }
                    },
                    error: (err: any) => {
                        console.error('Update user error:', err);
                        this.global.error(this.global.extractError(err));
                    }
                });
            } else {
                // Add User
                const payload = {
                    name: formData.userName,
                    email: formData.userEmail,
                    password: formData.userPassword,
                    roleId: formData.userRole,
                    tenantId: this.selectedTenant.id
                };

                this.global.post<any>('/api/v1/users', payload).subscribe({
                    next: (response: ApiResponse) => {
                        if (response.success) {
                            this.global.success('User added successfully');
                            this.closeUserModal();
                            this.viewDetails(this.selectedTenant, this.activeTab);
                        } else {
                            this.global.error(response.message || 'Failed to add user');
                        }
                    },
                    error: (err: any) => {
                        console.error('Add user error:', err);
                        this.global.error(this.global.extractError(err));
                    }
                });
            }
        } else {
            this.markFormGroupTouched(this.userForm);
        }
    }

    async removeUser(user: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/users/${user.id}`,
            `Are you sure you want to remove ${user.name} from this tenant?`
        );
        if (confirmed) {
            this.viewDetails(this.selectedTenant, this.activeTab);
        }
    }

    openRoleModal(role: any = null) {
        this.showRoleModal = true;
        this.editingRole = role;
        this.roleEditMode = !!role;

        if (role) {
            this.roleForm.patchValue({
                roleName: role.name,
                roleDescription: role.description
            });
        } else {
            this.roleForm.reset();
        }
    }


    closeRoleModal() {
        this.showRoleModal = false;
        this.editingRole = null;
        this.roleEditMode = false;
        this.roleForm.reset();
    }

    onRoleSubmit() {
        if (this.roleForm.valid && this.selectedTenant) {
            const formData = this.roleForm.value;

            if (this.roleEditMode && this.editingRole) {
                // Update Role
                this.global.put<any>(`/api/v1/roles/${this.editingRole.id}`, {
                    name: formData.roleName,
                    description: formData.roleDescription
                }).subscribe({
                    next: (response: ApiResponse) => {
                        if (response.success) {
                            this.global.success('Role updated successfully');
                            this.closeRoleModal();
                            this.viewDetails(this.selectedTenant, this.activeTab);
                        } else {
                            this.global.error(response.message || 'Failed to update role');
                        }
                    },
                    error: (err: any) => {
                        console.error('Update role error:', err);
                        this.global.error(this.global.extractError(err) || 'An error occurred while updating role');
                    }
                });
            } else {
                // Create Role
                const payload = {
                    name: formData.roleName,
                    description: formData.roleDescription,
                    tenantId: this.selectedTenant.id
                };

                this.global.post<any>('/api/v1/roles', payload).subscribe({
                    next: (response: ApiResponse) => {
                        if (response.success) {
                            this.global.success('Role created successfully');
                            this.closeRoleModal();
                            this.viewDetails(this.selectedTenant, this.activeTab);
                        } else {
                            this.global.error(response.message || 'Failed to create role');
                        }
                    },
                    error: (err: any) => {
                        console.error('Create role error:', err);
                        this.global.error(this.global.extractError(err) || 'An error occurred while creating role');
                    }
                });
            }
        } else {
            this.markFormGroupTouched(this.roleForm);
        }
    }

    async deleteRole(role: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/roles/${role.id}`,
            `Are you sure you want to delete role ${role.name}?`
        );
        if (confirmed) {
            this.viewDetails(this.selectedTenant, this.activeTab);
        }
    }

    openInviteUserModal() {
        this.showInviteUserModal = true;
        this.inviteForm.reset();
        if (this.roles.length > 0) {
            this.inviteForm.patchValue({ inviteRole: this.roles[0].id });
        }
    }

    closeInviteUserModal() {
        this.showInviteUserModal = false;
        this.inviteForm.reset();
    }

    onInviteSubmit() {
        if (this.inviteForm.valid && this.selectedTenant) {
            const formData = this.inviteForm.value;
            const payload = {
                email: formData.inviteEmail,
                roleId: formData.inviteRole,
                tenantId: this.selectedTenant.id
            };

            this.global.post<any>('/api/v1/invitations', payload).subscribe({
                next: (response: ApiResponse) => {
                    if (response.success) {
                        this.global.success('Invitation sent successfully');
                        this.closeInviteUserModal();
                        this.viewDetails(this.selectedTenant, this.activeTab); // Refresh invitations list
                    } else {
                        this.global.error(response.message || 'Failed to send invitation');
                    }
                },
                error: (err: any) => {
                    console.error('Invite error:', err);
                    this.global.error(this.global.extractError(err) || 'An error occurred while sending invitation');
                }
            });
        } else {
            this.markFormGroupTouched(this.inviteForm);
        }
    }

    resendInvitation(invite: any) {
        this.global.post<any>(`/api/v1/invitations/${invite.id}/resend`, {}).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.global.success('Invitation resent successfully');
                    this.viewDetails(this.selectedTenant, this.activeTab);
                }
            },
            error: (err: any) => {
                console.error('Resend error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while resending invitation');
            }
        });
    }

    async cancelInvitation(invite: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/invitations/${invite.id}`,
            `Are you sure you want to cancel invitation for ${invite.email}?`
        );
        if (confirmed) {
            this.viewDetails(this.selectedTenant, this.activeTab);
        }
    }

    changePlan(plan: any) {
        if (plan.current) return;
        this.selectedPlan = plan;
        this.showPlanConfirmationModal = true;
    }

    confirmPlanChange() {
        if (this.selectedPlan && this.selectedTenant) {
            this.global.put<any>(`/api/v1/tenants/${this.selectedTenant.id}/plan`, {
                planName: this.selectedPlan.name
            }).subscribe({
                next: (response: ApiResponse) => {
                    if (response.success) {
                        this.global.success('Plan updated successfully');
                        this.showPlanConfirmationModal = false;
                        this.selectedPlan = null;
                        this.viewDetails(this.selectedTenant, this.activeTab); // Refresh subscription details
                    } else {
                        this.global.error(response.message || 'Failed to update plan');
                    }
                },
                error: (err: any) => {
                    console.error('Plan update error:', err);
                    this.global.error(this.global.extractError(err) || 'An error occurred while updating plan');
                }
            });
        }
    }

    closePlanConfirmation() {
        this.showPlanConfirmationModal = false;
        this.selectedPlan = null;
    }

    openCustomPlanModal() {
        this.showCustomPlanModal = true;
        this.customPlanForm.reset({
            price: 0,
            yearlyPrice: 0,
            maxUsers: -1,
            maxConversationsPerMonth: -1,
            maxMessagesPerConversation: -1,
            maxStorage: -1,
            maxDocuments: -1,
            maxApiCallsPerMonth: -1,
            isPublic: false,
            isActive: true
        });
    }

    closeCustomPlanModal() {
        this.showCustomPlanModal = false;
        this.customPlanForm.reset();
    }

    onCustomPlanSubmit() {
        if (this.customPlanForm.valid && this.selectedTenant) {
            const formData = this.customPlanForm.value;
            const payload = {
                ...formData,
                tenantId: this.selectedTenant.id
            };

            this.global.post<any>('/api/v1/plans', payload).subscribe({
                next: (response: ApiResponse) => {
                    if (response.success) {
                        this.global.success('Custom plan created successfully');
                        this.closeCustomPlanModal();
                        this.loadGlobalPlans(this.selectedTenant.id); // Refresh plans list for this tenant
                    } else {
                        this.global.error(response.message || 'Failed to create custom plan');
                    }
                },
                error: (err: any) => {
                    console.error('Create custom plan error:', err);
                    this.global.error(this.global.extractError(err) || 'An error occurred while creating custom plan');
                }
            });
        } else {
            this.markFormGroupTouched(this.customPlanForm);
        }
    }

    async deleteTenant(tenant: any) {
        const confirmed = await this.global.confirmDelete(
            `/api/v1/tenants/${tenant.id}`,
            `Are you sure you want to delete tenant ${tenant.tenantName}?`
        );
        if (confirmed) {
            this.loadTenants();
        }
    }

    cancel() {
        this.viewMode = 'list';
        this.tenantForm.reset();
        this.selectedTenant = null;
        this.loadTenants(this.tenantsPagination.page);
    }

    onSubmit() {
        if (this.tenantForm.valid) {
            const formData = this.tenantForm.value;
            
            // Build settings object with mandatory fields
            const settings = {
                contactEmail: formData.contactEmail,
                phone: formData.phone,
                address: formData.address,
                billing: {
                    billingEmail: formData.billingEmail,
                    billingAddress: formData.billingAddress,
                    ...(formData.taxId && { taxId: formData.taxId })
                }
            };
            
            // Prepare data for API
            const apiData: any = {
                tenantName: formData.tenantName,
                tenantSlug: formData.tenantSlug,
                settings: settings
            };
            
            // Include owner info for create/update
            if (formData.name) apiData.name = formData.name;
            if (formData.email) apiData.email = formData.email;
            if (formData.password) apiData.password = formData.password;
            
            if (this.editMode && this.editingTenantId) {
                // Call Update API
                this.global.put<any>(`/api/v1/tenants/${this.editingTenantId}`, apiData).subscribe({
                    next: (response: ApiResponse) => {
                        if (response.success) {
                            this.global.success(response.message || 'Tenant updated successfully');
                            this.loadTenants();
                            this.viewMode = 'list';
                            this.tenantForm.reset();
                        } else {
                            this.global.error(response.message || 'Update failed');
                        }
                    },
                    error: (err: any) => {
                        console.error('Update error:', err);
                        this.global.error(this.global.extractError(err) || 'An error occurred during update');
                    }
                });
            } else {
                // Call Register API
                this.global.post<any>('/api/v1/auth/register', apiData).subscribe({
                    next: (response: ApiResponse) => {
                        if (response.success) {
                            this.global.success(response.message || 'Tenant registered successfully');
                            this.loadTenants();
                            this.viewMode = 'list';
                            this.tenantForm.reset();
                        } else {
                            this.global.error(response.message || 'Registration failed');
                        }
                    },
                    error: (err: any) => {
                        console.error('Registration error:', err);
                        this.global.error(this.global.extractError(err) || 'An error occurred during registration');
                    }
                });
            }
        } else {
            this.markFormGroupTouched(this.tenantForm);
        }
    }

    private markFormGroupTouched(formGroup: FormGroup) {
        Object.values(formGroup.controls).forEach((control: any) => {
            control.markAsTouched();
            if (control.controls) {
                this.markFormGroupTouched(control as FormGroup);
            }
        });
    }

    // Custom validator for Tax ID / VAT Number (10-15 digits, only if present)
    taxIdValidator(control: AbstractControl): ValidationErrors | null {
        const value = control.value;
        // If empty, it's valid (optional field)
        if (!value || value.trim() === '') {
            return null;
        }
        // Remove any non-digit characters for validation
        const digitsOnly = value.replace(/\D/g, '');
        // Check if it's between 10 and 15 digits
        if (digitsOnly.length >= 10 && digitsOnly.length <= 15) {
            return null;
        }
        return { taxIdInvalid: true };
    }

    // Input handler for phone number - only allow numbers and common formatting characters
    onPhoneInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        let value = input.value;
        // Allow only numbers, +, -, spaces, parentheses, and dots
        value = value.replace(/[^\d+\-() .]/g, '');
        // Enforce max length
        if (value.length > 16) {
            value = value.substring(0, 16);
        }
        // Update the form control
        this.tenantForm.patchValue({ phone: value }, { emitEvent: false });
    }

    // Input handler for Tax ID - allow alphanumeric and common separators
    onTaxIdInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        let value = input.value;
        // Allow alphanumeric characters (letters and digits) and common separators (-, space)
        value = value.replace(/[^a-zA-Z0-9\-\s]/g, '');
        // Enforce max length
        if (value.length > 15) {
            value = value.substring(0, 15);
        }
        // Update the form control
        this.tenantForm.patchValue({ taxId: value }, { emitEvent: false });
    }

    // ========================================
    // SUBSCRIPTION MANAGEMENT METHODS
    // ========================================

    loadSubscriptionDetails() {
        if (!this.selectedTenant) {
            console.warn('⚠️ No selected tenant');
            return;
        }

        console.log('🔄 Loading subscription details for tenant:', this.selectedTenant.id);

        // Load the actual subscription data first
        this.global.get<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}`).subscribe({
            next: (response: ApiResponse) => {
                console.log('📊 Subscription API response:', response);
                
                if (response.success && response.data) {
                    const sub = response.data;
                    this.subscription = {
                        planName: sub.plan?.displayName || 'Unknown',
                        displayName: sub.plan?.displayName || 'Unknown',
                        description: sub.plan?.description || '',
                        price: `$${sub.plan?.price || 0}`,
                        interval: sub.plan?.interval || 'monthly',
                        status: sub.status,
                        maxUsers: sub.plan?.maxUsers || 0,
                        maxStorage: sub.plan?.maxStorage || 0,
                        billingStart: sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toISOString().split('T')[0] : '',
                        billingEnd: sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toISOString().split('T')[0] : '',
                        trialEnd: sub.trialEndsAt ? new Date(sub.trialEndsAt).toISOString().split('T')[0] : null,
                        stripeCustomerId: sub.stripeCustomerId,
                        stripeSubscriptionId: sub.stripeSubscriptionId,
                        razorpayCustomerId: sub.razorpayCustomerId,
                        razorpaySubscriptionId: sub.razorpaySubscriptionId
                    };

                    console.log('✅ Subscription loaded successfully:', this.subscription);
                }
            },
            error: (err: any) => {
                console.error('❌ Load subscription error:', err);
                console.error('Error details:', err.error);
                
                // Show no subscription warning if not found
                this.subscription = {
                    planName: 'No Subscription',
                    displayName: 'No Active Subscription',
                    description: 'This tenant does not have an active subscription. Create one to enable access.',
                    price: '$0',
                    interval: 'N/A',
                    status: 'EXPIRED',
                    maxUsers: 0,
                    maxStorage: 0,
                    billingStart: '',
                    billingEnd: '',
                    trialEnd: null,
                    stripeCustomerId: null,
                    stripeSubscriptionId: null,
                    razorpayCustomerId: null,
                    razorpaySubscriptionId: null
                };
            }
        });

        // Load usage stats
        this.global.get<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/usage`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.usageStats = response.data;
                }
            },
            error: (err: any) => {
                console.error('Load usage stats error:', err);
            }
        });

        // Load subscription history
        this.global.get<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/history`).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.subscriptionHistory = response.data.map((h: any) => ({
                        action: h.action,
                        details: h.details,
                        date: h.createdAt ? new Date(h.createdAt).toLocaleString() : '',
                        user: h.adminUser?.name || 'System'
                    }));
                }
            },
            error: (err: any) => {
                console.error('Load subscription history error:', err);
            }
        });
    }

    suspendSubscription() {
        this.showSuspendModal = true;
    }

    closeSuspendModal() {
        this.showSuspendModal = false;
    }

    confirmSuspend(reason: string = '') {
        if (!this.selectedTenant) return;

        this.global.post<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/suspend`, { reason }).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.global.success('Subscription suspended successfully');
                    this.closeSuspendModal();
                    this.viewDetails(this.selectedTenant, 'subscription');
                } else {
                    this.global.error(response.message || 'Failed to suspend subscription');
                }
            },
            error: (err: any) => {
                console.error('Suspend error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while suspending subscription');
            }
        });
    }

    reactivateSubscription() {
        if (!this.selectedTenant) return;

        this.global.post<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/reactivate`, {}).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.global.success('Subscription reactivated successfully');
                    this.viewDetails(this.selectedTenant, 'subscription');
                } else {
                    this.global.error(response.message || 'Failed to reactivate subscription');
                }
            },
            error: (err: any) => {
                console.error('Reactivate error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while reactivating subscription');
            }
        });
    }

    scheduleCancelSubscription() {
        this.showCancelModal = true;
    }

    closeCancelModal() {
        this.showCancelModal = false;
    }

    confirmScheduleCancel() {
        if (!this.selectedTenant) return;

        this.global.post<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/cancel-scheduled`, {}).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.global.success('Subscription will be cancelled at end of billing period');
                    this.closeCancelModal();
                    this.viewDetails(this.selectedTenant, 'subscription');
                } else {
                    this.global.error(response.message || 'Failed to schedule cancellation');
                }
            },
            error: (err: any) => {
                console.error('Schedule cancel error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while scheduling cancellation');
            }
        });
    }

    confirmCancelImmediately() {
        if (!this.selectedTenant) return;

        this.global.post<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/cancel-immediate`, {}).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.global.success('Subscription cancelled immediately');
                    this.closeCancelModal();
                    this.viewDetails(this.selectedTenant, 'subscription');
                } else {
                    this.global.error(response.message || 'Failed to cancel subscription');
                }
            },
            error: (err: any) => {
                console.error('Cancel immediate error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while cancelling subscription');
            }
        });
    }

    resumeSubscription() {
        if (!this.selectedTenant) return;

        this.global.post<any>(`/api/v1/subscriptions/tenant/${this.selectedTenant.id}/resume`, {}).subscribe({
            next: (response: ApiResponse) => {
                if (response.success) {
                    this.global.success('Subscription resumed successfully');
                    this.viewDetails(this.selectedTenant, 'subscription');
                } else {
                    this.global.error(response.message || 'Failed to resume subscription');
                }
            },
            error: (err: any) => {
                console.error('Resume error:', err);
                this.global.error(this.global.extractError(err) || 'An error occurred while resuming subscription');
            }
        });
    }

    getStatusBadgeClass(status: string): string {
        const statusMap: { [key: string]: string } = {
            'ACTIVE': 'bg-success',
            'TRIAL': 'bg-info',
            'SUSPENDED': 'bg-warning',
            'CANCELLED': 'bg-danger',
            'EXPIRED': 'bg-secondary'
        };
        return statusMap[status] || 'bg-secondary';
    }

    getUsagePercentage(used: number, max: number): number {
        if (max === -1) return 0; // Unlimited
        return Math.min((used / max) * 100, 100);
    }

    getUsageBarClass(percentage: number): string {
        if (percentage >= 90) return 'bg-danger';
        if (percentage >= 75) return 'bg-warning';
        return 'bg-success';
    }
}
