import { Request, Response } from 'express';
import prisma from '@/config/database';

class ChannelController {
    async getAll(req: Request, res: Response) {
        try {
            const channels = await prisma.agentChannel.findMany({
                orderBy: { name: 'asc' }
            });

            res.status(200).json({
                success: true,
                data: channels,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Get all channels error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to fetch channels',
                timestamp: new Date().toISOString()
            });
        }
    }

    async create(req: Request, res: Response) {
        try {
            const channel = await prisma.agentChannel.create({
                data: req.body
            });

            res.status(201).json({
                success: true,
                message: 'Channel created successfully',
                data: channel,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Create channel error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to create channel',
                timestamp: new Date().toISOString()
            });
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const channel = await prisma.agentChannel.update({
                where: { id },
                data: req.body
            });

            res.status(200).json({
                success: true,
                message: 'Channel updated successfully',
                data: channel,
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Update channel error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to update channel',
                timestamp: new Date().toISOString()
            });
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await prisma.agentChannel.delete({
                where: { id }
            });

            res.status(200).json({
                success: true,
                message: 'Channel deleted successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error: any) {
            console.error('Delete channel error:', error);
            res.status(500).json({
                success: false,
                error: error.message || 'Failed to delete channel',
                timestamp: new Date().toISOString()
            });
        }
    }
}

export default new ChannelController();
