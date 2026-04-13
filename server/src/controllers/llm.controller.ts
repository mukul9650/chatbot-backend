import { Request, Response } from 'express';
import prisma from '@/config/database';

class LLMController {
    async create(req: Request, res: Response) {
        try {
            const { name, displayName, provider, description, isActive } = req.body;

            const llm = await prisma.lLM.create({
                data: {
                    name,
                    displayName,
                    provider,
                    description,
                    isActive: isActive ?? true
                }
            });

            res.status(201).json({
                success: true,
                message: 'LLM created successfully',
                data: llm,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create LLM error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create LLM',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getAll(req: Request, res: Response) {
        try {
            const llms = await prisma.lLM.findMany({
                orderBy: { displayName: 'asc' }
            });

            res.status(200).json({
                success: true,
                data: llms,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all LLMs error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch LLMs',
                timestamp: new Date().toISOString()
            });
        }
    }

    async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;

            const llm = await prisma.lLM.findUnique({
                where: { id }
            });

            if (!llm) {
                return res.status(404).json({
                    success: false,
                    error: 'LLM not found',
                    timestamp: new Date().toISOString()
                });
            }

            res.status(200).json({
                success: true,
                data: llm,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get LLM by ID error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch LLM',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { name, displayName, provider, description, badge, isActive } = req.body;

            const llm = await prisma.lLM.update({
                where: { id },
                data: {
                    name,
                    displayName,
                    provider,
                    description,
                    badge,
                    isActive
                }
            });

            res.status(200).json({
                success: true,
                message: 'LLM updated successfully',
                data: llm,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update LLM error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update LLM',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;

            await prisma.lLM.delete({
                where: { id }
            });

            res.status(200).json({
                success: true,
                message: 'LLM deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete LLM error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete LLM',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new LLMController();
