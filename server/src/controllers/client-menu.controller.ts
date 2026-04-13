import { Request, Response } from 'express';
import prisma from '@/config/database';

class ClientMenuController {
    async create(req: Request, res: Response) {
        try {
            const { name, displayName, route, icon, parentId, order, isActive } = req.body;

            const clientMenu = await prisma.clientMenu.create({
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
                message: 'Client menu created successfully',
                data: clientMenu,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create client menu error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create client menu',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getAll(req: Request, res: Response) {
        try {
            const clientMenus = await prisma.clientMenu.findMany({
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
                data: clientMenus,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all client menus error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch client menus',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getHierarchy(req: Request, res: Response) {
        try {
            // Get only root menus (no parent) with their children
            const rootMenus = await prisma.clientMenu.findMany({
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
            console.error('Get client menu hierarchy error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch client menu hierarchy',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const clientMenu = await prisma.clientMenu.findUnique({
                where: { id },
                include: {
                    parent: true,
                    children: {
                        orderBy: { order: 'asc' }
                    }
                }
            });

            if (!clientMenu) {
                return res.status(404).json({
                    success: false,
                    error: 'Client menu not found',
                    timestamp: new Date().toISOString()
                });
            }

            res.status(200).json({
                success: true,
                data: clientMenu,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get client menu by ID error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch client menu',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name, displayName, route, icon, parentId, order, isActive } = req.body;

            const clientMenu = await prisma.clientMenu.update({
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
                message: 'Client menu updated successfully',
                data: clientMenu,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update client menu error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update client menu',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;

            await prisma.clientMenu.delete({
                where: { id }
            });

            res.status(200).json({
                success: true,
                message: 'Client menu deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete client menu error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete client menu',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new ClientMenuController();
