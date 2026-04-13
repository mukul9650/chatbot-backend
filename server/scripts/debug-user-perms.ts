import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function debugUser(email: string) {
    try {
        const user = await (prisma as any).adminUser.findUnique({
            where: { email },
            include: {
                backendRole: {
                    include: {
                        backendRolePermissions: {
                            include: {
                                permission: true
                            }
                        }
                    }
                }
            }
        });

        if (!user) {
            console.log(`❌ User ${email} not found`);
            return;
        }

        console.log(`👤 User: ${user.name} (${user.email})`);
        console.log(`🎭 Role: ${user.backendRole?.name || 'No Role'}`);
        console.log(`🔐 Permissions:`);
        user.backendRole?.backendRolePermissions?.forEach((rp: any) => {
            console.log(`   - ${rp.permission.resource}:${rp.permission.action} (${rp.permission.name})`);
        });

    } catch (error) {
        console.error('Error debugging user:', error);
    } finally {
        await prisma.$disconnect();
    }
}

const email = process.argv[2] || 'kishan.yadav@gmail.com';
debugUser(email);
