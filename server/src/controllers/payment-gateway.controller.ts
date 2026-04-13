import { Request, Response } from 'express';
import paymentGatewayService from '@/services/payment-gateway.service';
import { sendSuccess, sendError } from '@/utils/response';
import { StatusCodes } from 'http-status-codes';

class PaymentGatewayController {
    async getAll(req: Request, res: Response) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await paymentGatewayService.findAll(page, limit);
            return sendSuccess(res, result, 'Payment gateways fetched successfully');
        } catch (error: any) {
            return sendError(res, error.message || 'Failed to fetch payment gateways', StatusCodes.INTERNAL_SERVER_ERROR);
        }
    }

    async getById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const gateway = await paymentGatewayService.findById(id);
            if (!gateway) {
                return sendError(res, 'Payment gateway not found', StatusCodes.NOT_FOUND);
            }
            return sendSuccess(res, gateway, 'Payment gateway fetched successfully');
        } catch (error: any) {
            return sendError(res, error.message || 'Failed to fetch payment gateway', StatusCodes.INTERNAL_SERVER_ERROR);
        }
    }

    async create(req: Request, res: Response) {
        try {
            const gateway = await paymentGatewayService.create(req.body);
            return sendSuccess(res, gateway, 'Payment gateway created successfully', StatusCodes.CREATED);
        } catch (error: any) {
            return sendError(res, error.message || 'Failed to create payment gateway', StatusCodes.INTERNAL_SERVER_ERROR);
        }
    }

    async update(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const gateway = await paymentGatewayService.update(id, req.body);
            return sendSuccess(res, gateway, 'Payment gateway updated successfully');
        } catch (error: any) {
            return sendError(res, error.message || 'Failed to update payment gateway', StatusCodes.INTERNAL_SERVER_ERROR);
        }
    }

    async delete(req: Request, res: Response) {
        try {
            const { id } = req.params;
            await paymentGatewayService.delete(id);
            return sendSuccess(res, null, 'Payment gateway deleted successfully');
        } catch (error: any) {
            return sendError(res, error.message || 'Failed to delete payment gateway', StatusCodes.INTERNAL_SERVER_ERROR);
        }
    }
}

export default new PaymentGatewayController();
