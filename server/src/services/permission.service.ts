import prisma from '@/config/database';
import { NotFoundError, ConflictError } from '@/utils/errors';

export interface CreatePermissionData {
    name: string;
    description?: string;
    resource: string;
    action: string;
}

export interface UpdatePermissionData {
    name?: string;
    description?: string;
    resource?: string;
    action?: string;
}

export interface BackendMenu {
    id: string;
    name: string;
    displayName: string;
    route: string | null;
    icon: string | null;
    parentId: string | null;
    order: number;
    isActive: boolean;
    children?: BackendMenu[];
}

/**
 * Backend Permission Service
 * 
 * Handles permissions for backend/admin users (from backend menus)
 * Uses 'permissions' table (separate from tenant_permission)
 */
class PermissionService {
    /**
     * Get all backend permissions grouped by resource
     */
    async getAll() {
        const permissions = await prisma.permission.findMany({
            orderBy: [
                { resource: 'asc' },
                { action: 'asc' },
            ],
        });

        // Group by resource
        const grouped = permissions.reduce((acc, perm) => {
            if (!acc[perm.resource]) {
                acc[perm.resource] = [];
            }
            acc[perm.resource].push(perm);
            return acc;
        }, {} as Record<string, typeof permissions>);

        return {
            permissions,
            grouped,
        };
    }

    /**
     * Get backend permissions grouped by resource (for matrix display)
     */
    async getGroupedByResource() {
        const permissions = await prisma.permission.findMany({
            orderBy: [
                { resource: 'asc' },
                { action: 'asc' },
            ],
        });

        // Group by resource and organize actions
        const grouped = permissions.reduce((acc, perm) => {
            if (!acc[perm.resource]) {
                acc[perm.resource] = {
                    resource: perm.resource,
                    displayName: this.formatResourceName(perm.resource),
                    actions: {
                        create: null,
                        view: null,
                        edit: null,
                        delete: null,
                    },
                };
            }

            // Map action to the appropriate key
            const actionKey = perm.action.toLowerCase() as 'create' | 'view' | 'edit' | 'delete';
            if (['create', 'view', 'edit', 'delete'].includes(actionKey)) {
                acc[perm.resource].actions[actionKey] = perm;
            }

            return acc;
        }, {} as Record<string, any>);

        return Object.values(grouped);
    }

    /**
     * Get a backend permission by ID
     */
    async getById(id: string) {
        const permission = await prisma.permission.findUnique({
            where: { id },
        });

        if (!permission) {
            throw new NotFoundError('Permission not found');
        }

        return permission;
    }

    /**
     * Create a new backend permission
     */
    async create(data: CreatePermissionData) {
        // Check if permission already exists
        const existing = await prisma.permission.findFirst({
            where: {
                name: data.name,
            },
        });

        if (existing) {
            throw new ConflictError(`Permission with name "${data.name}" already exists`);
        }

        return prisma.permission.create({
            data,
        });
    }

    /**
     * Update a backend permission
     */
    async update(id: string, data: UpdatePermissionData) {
        // Check if permission exists
        await this.getById(id);

        // Check if name is being changed and conflicts
        if (data.name) {
            const nameConflict = await prisma.permission.findFirst({
                where: {
                    id: { not: id },
                    name: data.name,
                },
            });

            if (nameConflict) {
                throw new ConflictError(`Permission with name "${data.name}" already exists`);
            }
        }

        return prisma.permission.update({
            where: { id },
            data,
        });
    }

    /**
     * Delete a backend permission
     */
    async delete(id: string) {
        // Check if permission exists
        await this.getById(id);

        // Check if permission is assigned to any backend roles
        const roleCount = await prisma.backendRolePermission.count({
            where: { permissionId: id },
        });

        if (roleCount > 0) {
            throw new ConflictError(`Cannot delete permission. It is assigned to ${roleCount} backend role(s)`);
        }

        await prisma.permission.delete({
            where: { id },
        });

        return { success: true };
    }

    /**
     * Sync backend permissions from backend menus (Menu model)
     * This creates permissions for each backend menu item with standard CRUD actions
     */
    async syncFromBackendMenus() {
        try {
            // Fetch backend menus from database
            const menus = await prisma.menu.findMany({
                where: { isActive: true },
                include: {
                    children: {
                        where: { isActive: true },
                        orderBy: { order: 'asc' },
                    },
                },
                orderBy: { order: 'asc' },
            });

            // Build hierarchy
            const menuMap = new Map<string, BackendMenu>();
            const rootMenus: BackendMenu[] = [];

            menus.forEach(menu => {
                menuMap.set(menu.id, {
                    id: menu.id,
                    name: menu.name,
                    displayName: menu.displayName,
                    route: menu.route,
                    icon: menu.icon,
                    parentId: menu.parentId,
                    order: menu.order,
                    isActive: menu.isActive,
                    children: menu.children?.map(child => ({
                        id: child.id,
                        name: child.name,
                        displayName: child.displayName,
                        route: child.route,
                        icon: child.icon,
                        parentId: child.parentId,
                        order: child.order,
                        isActive: child.isActive,
                    })) || [],
                });
            });

            menus.forEach(menu => {
                if (!menu.parentId) {
                    rootMenus.push(menuMap.get(menu.id)!);
                }
            });

            const permissionsToCreate: CreatePermissionData[] = [];

            // Recursively process menus
            const processMenu = (menu: BackendMenu) => {
                if (!menu.isActive) return;

                // Convert menu name to resource name (e.g., "tenant-management" -> "tenant_management")
                const resource = this.menuNameToResource(menu.name);

                // Create standard CRUD permissions for each menu
                const actions = ['create', 'view', 'edit', 'delete'];
                actions.forEach(action => {
                    const permissionName = `${resource}.${action}`;
                    const description = `${this.capitalize(action)} ${menu.displayName}`;

                    permissionsToCreate.push({
                        name: permissionName,
                        description,
                        resource,
                        action,
                    });
                });

                // Process children
                if (menu.children && menu.children.length > 0) {
                    menu.children.forEach(child => processMenu(child));
                }
            };

            // Process all root menus
            rootMenus.forEach(menu => processMenu(menu));

            // Upsert backend permissions (uses permissions table)
            const results = await Promise.all(
                permissionsToCreate.map(permData =>
                    prisma.permission.upsert({
                        where: { name: permData.name },
                        update: {
                            description: permData.description,
                            resource: permData.resource,
                            action: permData.action,
                        },
                        create: permData,
                    })
                )
            );

            return {
                success: true,
                synced: results.length,
                permissions: results,
            };
        } catch (error: any) {
            console.error('Error syncing backend permissions from menus:', error.message);
            throw new Error(`Failed to sync backend permissions: ${error.message}`);
        }
    }

    /**
     * Format resource name for display
     */
    private formatResourceName(resource: string): string {
        return resource
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    /**
     * Convert menu name to resource name
     * e.g., "tenant-management" -> "tenant_management", "apiKeys" -> "api_keys"
     */
    private menuNameToResource(menuName: string): string {
        return menuName
            .replace(/-/g, '_')
            .replace(/([A-Z])/g, '_$1')
            .toLowerCase()
            .replace(/^_/, '');
    }

    /**
     * Capitalize first letter
     */
    private capitalize(str: string): string {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
}

export default new PermissionService();
