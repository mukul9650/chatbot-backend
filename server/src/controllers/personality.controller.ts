import { Request, Response } from 'express';
import prisma from '@/config/database';

class PersonalityController {
    async getAll(req: Request, res: Response) {
        try {
            const personalities = await prisma.agentPersonality.findMany({
                orderBy: { name: 'asc' }
            });

            res.status(200).json({
                success: true,
                data: personalities,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all personalities error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch personalities',
                timestamp: new Date().toISOString()
            });
        }
    }

    async create(req: Request, res: Response) {
        try {
            const personality = await prisma.agentPersonality.create({
                data: req.body
            });

            res.status(201).json({
                success: true,
                message: 'Personality created successfully',
                data: personality,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create personality error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create personality',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const personality = await prisma.agentPersonality.update({
                where: { id },
                data: req.body
            });

            res.status(200).json({
                success: true,
                message: 'Personality updated successfully',
                data: personality,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update personality error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update personality',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await prisma.agentPersonality.delete({
                where: { id }
            });

            res.status(200).json({
                success: true,
                message: 'Personality deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete personality error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete personality',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new PersonalityController();
