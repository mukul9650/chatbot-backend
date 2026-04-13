import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import prisma from '@/config/database';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { ConflictError } from '@/utils/errors';

class PlanController {
    /**
     * Create a new plan
     */
    create = [
        validate([
            body('name').isString().trim().notEmpty().withMessage('Plan Code is required'),
            body('displayName').isString().trim().notEmpty().withMessage('Plan Name is required'),
            body('price').isNumeric().withMessage('Monthly Price must be a number'),
            body('yearlyPrice').optional().isNumeric().withMessage('Yearly Price must be a number'),
            body('isPublic').optional().isBoolean(),
            body('isActive').optional().isBoolean(),
            body('maxUsers').isInt().withMessage('Max Users must be an integer'),
            body('maxConversationsPerMonth').isInt().withMessage('Max Conversations must be an integer'),
            body('maxMessagesPerConversation').isInt().withMessage('Max Messages must be an integer'),
            body('maxStorage').isInt().withMessage('Max Storage must be an integer'),
            body('maxDocuments').isInt().withMessage('Max Documents must be an integer'),
            body('maxApiCallsPerMonth').isInt().withMessage('Max API Calls must be an integer'),
            body('allowedAiModels').optional().isArray(),
            body('apiAccess').optional().isBoolean(),
            body('analyticsLevel').optional().isString(),
            body('customBranding').optional().isString(),
            body('webhooks').optional().isBoolean(),
            body('customIntegrations').optional().isBoolean(),
            body('sso').optional().isBoolean(),
            body('customDomain').optional().isBoolean(),
            body('sla').optional().isBoolean(),
            body('compliance').optional().isBoolean(),
            body('tenantId').optional().isUUID().withMessage('Valid Tenant ID is required'),
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const planData = req.body;

                // Check if plan code already exists
                const existingPlan = await prisma.plan.findUnique({
                    where: { name: planData.name }
                });

                if (existingPlan) {
                    throw new ConflictError('Plan Code already exists');
                }

                const plan = await prisma.plan.create({
                    data: {
                        ...planData,
                        price: planData.price.toString(), // Prisma Decimal expects string or number
                        yearlyPrice: planData.yearlyPrice ? planData.yearlyPrice.toString() : null,
                        tenantId: planData.tenantId || null,
                    }
                });

                sendSuccess(res, plan, 'Plan created successfully', 201);
            } catch (error) {
                next(error);
            }
        }
    ];

    /**
     * Get all plans
     */
    getAll = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { tenantId } = req.query;

            const plans = await prisma.plan.findMany({
                where: {
                    OR: [
                        { tenantId: null }, // Global plans
                        { tenantId: tenantId ? (tenantId as string) : undefined } // Tenant specific plans
                    ]
                },
                orderBy: { createdAt: 'desc' }
            });
            sendSuccess(res, plans, 'Plans retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /**
     * Get plan by ID
     */
    getById = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            const plan = await prisma.plan.findUnique({
                where: { id }
            });

            if (!plan) {
                sendSuccess(res, null, 'Plan not found', 404);
                return;
            }

            sendSuccess(res, plan, 'Plan retrieved successfully');
        } catch (error) {
            next(error);
        }
    };
    /**
     * Update a plan
     */
    update = [
        validate([
            body('name').optional().isString().trim().notEmpty().withMessage('Plan Code cannot be empty'),
            body('displayName').optional().isString().trim().notEmpty().withMessage('Plan Name cannot be empty'),
            body('price').optional().isNumeric().withMessage('Monthly Price must be a number'),
            body('yearlyPrice').optional().isNumeric().withMessage('Yearly Price must be a number'),
            body('isPublic').optional().isBoolean(),
            body('isActive').optional().isBoolean(),
            body('maxUsers').optional().isInt().withMessage('Max Users must be an integer'),
            body('maxConversationsPerMonth').optional().isInt().withMessage('Max Conversations must be an integer'),
            body('maxMessagesPerConversation').optional().isInt().withMessage('Max Messages must be an integer'),
            body('maxStorage').optional().isInt().withMessage('Max Storage must be an integer'),
            body('maxDocuments').optional().isInt().withMessage('Max Documents must be an integer'),
            body('maxApiCallsPerMonth').optional().isInt().withMessage('Max API Calls must be an integer'),
            body('allowedAiModels').optional().isArray(),
            body('apiAccess').optional().isBoolean(),
            body('analyticsLevel').optional().isString(),
            body('customBranding').optional().isString(),
            body('webhooks').optional().isBoolean(),
            body('customIntegrations').optional().isBoolean(),
            body('sso').optional().isBoolean(),
            body('customDomain').optional().isBoolean(),
            body('sla').optional().isBoolean(),
            body('compliance').optional().isBoolean(),
            body('tenantId').optional().isUUID().withMessage('Valid Tenant ID is required'),
        ]),
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const { id } = req.params;
                const planData = req.body;

                // Check if plan exists
                const existingPlan = await prisma.plan.findUnique({
                    where: { id }
                });

                if (!existingPlan) {
                    sendSuccess(res, null, 'Plan not found', 404);
                    return;
                }

                // Check if name is being updated and if it conflicts
                if (planData.name && planData.name !== existingPlan.name) {
                    const nameExists = await prisma.plan.findUnique({
                        where: { name: planData.name }
                    });

                    if (nameExists) {
                        throw new ConflictError('Plan Code already exists');
                    }
                }

                const updatedPlan = await prisma.plan.update({
                    where: { id },
                    data: {
                        ...planData,
                        price: planData.price ? planData.price.toString() : undefined,
                        yearlyPrice: planData.yearlyPrice ? planData.yearlyPrice.toString() : undefined,
                        tenantId: planData.tenantId === null ? null : (planData.tenantId || undefined),
                    }
                });

                sendSuccess(res, updatedPlan, 'Plan updated successfully');
            } catch (error) {
                next(error);
            }
        }
    ];
}

export default new PlanController();
