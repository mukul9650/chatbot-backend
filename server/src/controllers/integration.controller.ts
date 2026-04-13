import { Request, Response } from 'express';
import prisma from '@/config/database';

class IntegrationController {
    async create(req: Request, res: Response) {
        try {
            const { name, slug, icon, description, category, status, version, isActive } = req.body;

            const integration = await prisma.integration.create({
                data: {
                    name,
                    slug,
                    icon,
                    description,
                    category,
                    status,
                    version,
                    isActive: isActive ?? true
                }
            });

            return res.status(201).json({
                success: true,
                message: 'Integration created successfully',
                data: integration,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create Integration error:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to create integration',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getAll(_req: Request, res: Response) {
        try {
            const integrations = await prisma.integration.findMany({
                orderBy: { name: 'asc' }
            });

            return res.status(200).json({
                success: true,
                data: integrations,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all integrations error:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch integrations',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const integration = await prisma.integration.findUnique({
                where: { id }
            });

            if (!integration) {
                return res.status(404).json({
                    success: false,
                    error: 'Integration not found',
                    timestamp: new Date().toISOString()
                });
            }

            return res.status(200).json({
                success: true,
                data: integration,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get integration by ID error:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch integration',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const data = req.body;

            const integration = await prisma.integration.update({
                where: { id },
                data
            });

            return res.status(200).json({
                success: true,
                message: 'Integration updated successfully',
                data: integration,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update integration error:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to update integration',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;

            await prisma.integration.delete({
                where: { id }
            });

            return res.status(200).json({
                success: true,
                message: 'Integration deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete integration error:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete integration',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new IntegrationController();
