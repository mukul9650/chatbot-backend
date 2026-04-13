import { Request, Response } from 'express';
import prisma from '@/config/database';

class KnowledgeMasterController {
    async getAll(req: Request, res: Response) {
        try {
            const types = await prisma.knowledgeSourceMaster.findMany({
                orderBy: { name: 'asc' }
            });

            res.status(200).json({
                success: true,
                data: types,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all knowledge types error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch knowledge types',
                timestamp: new Date().toISOString()
            });
        }
    }

    async create(req: Request, res: Response) {
        try {
            const type = await prisma.knowledgeSourceMaster.create({
                data: req.body
            });

            res.status(201).json({
                success: true,
                message: 'Knowledge type created successfully',
                data: type,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create knowledge type error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create knowledge type',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const type = await prisma.knowledgeSourceMaster.update({
                where: { id },
                data: req.body
            });

            res.status(200).json({
                success: true,
                message: 'Knowledge type updated successfully',
                data: type,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update knowledge type error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update knowledge type',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await prisma.knowledgeSourceMaster.delete({
                where: { id }
            });

            res.status(200).json({
                success: true,
                message: 'Knowledge type deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete knowledge type error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete knowledge type',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new KnowledgeMasterController();
