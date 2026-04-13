import prisma from '@/config/database';

class PaymentGatewayService {
    async findAll(page: number = 1, limit: number = 10) {
        const skip = (page - 1) * limit;
        const [gateways, total] = await Promise.all([
            prisma.paymentGateway.findMany({
                skip,
                take: limit,
                orderBy: { name: 'asc' }
            }),
            prisma.paymentGateway.count()
        ]);

        return {
            gateways,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async findById(id: string) {
        return await prisma.paymentGateway.findUnique({
            where: { id }
        });
    }

    async create(data: { name: string; slug: string; config: any; isActive?: boolean }) {
        // If this gateway is being set to active, deactivate all others
        if (data.isActive) {
            await prisma.paymentGateway.updateMany({
                where: { isActive: true },
                data: { isActive: false }
            });
        }

        return await prisma.paymentGateway.create({
            data: {
                ...data,
                isActive: data.isActive ?? false
            }
        });
    }

    async update(id: string, data: { name?: string; slug?: string; config?: any; isActive?: boolean }) {
        // If this gateway is being set to active, deactivate all others
        if (data.isActive) {
            await prisma.paymentGateway.updateMany({
                where: {
                    isActive: true,
                    id: { not: id }
                },
                data: { isActive: false }
            });
        }

        return await prisma.paymentGateway.update({
            where: { id },
            data
        });
    }

    async delete(id: string) {
        return await prisma.paymentGateway.delete({
            where: { id }
        });
    }
}

export default new PaymentGatewayService();
