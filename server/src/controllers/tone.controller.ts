import { Request, Response } from 'express';
import prisma from '@/config/database';

class ToneController {
    /**
     * Get all agent tones
     */
    async getAll(_req: Request, res: Response) {
        try {
            const tones = await prisma.agentTone.findMany({
                orderBy: { name: 'asc' }
            });
            res.json({
                success: true,
                data: tones,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all tones error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch tones',
                timestamp: new Date().toISOString()
            });
        }
    }

    /**
     * Create a new agent tone
     */
    async create(req: Request, res: Response) {
        try {
            const tone = await prisma.agentTone.create({
                data: req.body
            });
            res.status(201).json({
                success: true,
                message: 'Tone created successfully',
                data: tone,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create tone error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create tone',
                timestamp: new Date().toISOString()
            });
        }
    }

    /**
     * Update an agent tone
     */
    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const tone = await prisma.agentTone.update({
                where: { id },
                data: req.body
            });
            res.json({
                success: true,
                message: 'Tone updated successfully',
                data: tone,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update tone error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update tone',
                timestamp: new Date().toISOString()
            });
        }
    }

    /**
     * Delete an agent tone
     */
    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await prisma.agentTone.delete({
                where: { id }
            });
            res.json({
                success: true,
                message: 'Tone deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete tone error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete tone',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new ToneController();
