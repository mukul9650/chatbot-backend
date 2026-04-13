import { Request, Response } from 'express';
import prisma from '@/config/database';

class MenuController {
    async create(req: Request, res: Response) {
        try {
            const { name, displayName, route, icon, parentId, order, isActive } = req.body;

            const menu = await prisma.menu.create({
                data: {
                    name,
                    displayName,
                    route,
                    icon,
                    parentId: parentId || null,
                    order: order ?? 0,
                    isActive: isActive ?? true
                },
                include: {
                    parent: true,
                    children: true
                }
            });

            res.status(201).json({
                success: true,
                message: 'Menu created successfully',
                data: menu,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create menu error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create menu',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getAll(req: Request, res: Response) {
        try {
            const menus = await prisma.menu.findMany({
                include: {
                    parent: true,
                    children: {
                        orderBy: { order: 'asc' }
                    }
                },
                orderBy: { order: 'asc' }
            });

            res.status(200).json({
                success: true,
                data: menus,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all menus error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch menus',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getHierarchy(req: Request, res: Response) {
        try {
            // Get only root menus (no parent) with their children
            const rootMenus = await prisma.menu.findMany({
                where: { parentId: null },
                include: {
                    children: {
                        orderBy: { order: 'asc' }
                    }
                },
                orderBy: { order: 'asc' }
            });

            res.status(200).json({
                success: true,
                data: rootMenus,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get menu hierarchy error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch menu hierarchy',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const menu = await prisma.menu.findUnique({
                where: { id },
                include: {
                    parent: true,
                    children: {
                        orderBy: { order: 'asc' }
                    }
                }
            });

            if (!menu) {
                return res.status(404).json({
                    success: false,
                    error: 'Menu not found',
                    timestamp: new Date().toISOString()
                });
            }

            res.status(200).json({
                success: true,
                data: menu,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get menu by ID error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch menu',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name, displayName, route, icon, parentId, order, isActive } = req.body;

            const menu = await prisma.menu.update({
                where: { id },
                data: {
                    name,
                    displayName,
                    route,
                    icon,
                    parentId: parentId || null,
                    order,
                    isActive
                },
                include: {
                    parent: true,
                    children: true
                }
            });

            res.status(200).json({
                success: true,
                message: 'Menu updated successfully',
                data: menu,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update menu error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update menu',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;

            await prisma.menu.delete({
                where: { id }
            });

            res.status(200).json({
                success: true,
                message: 'Menu deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete menu error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete menu',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new MenuController();
