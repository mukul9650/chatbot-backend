import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    const integrations = [
        { name: 'Slack', slug: 'slack', icon: 'fab fa-slack', description: 'Send bot notifications to Slack.', category: 'Communication', status: 'connected', version: '2.4.0' },
        { name: 'WhatsApp', slug: 'whatsapp', icon: 'fab fa-whatsapp', description: 'Communicate via WhatsApp Business.', category: 'Communication', status: 'disconnected', version: '1.2.1' },
        { name: 'HubSpot', slug: 'hubspot', icon: 'fab fa-hubspot', description: 'Sync conversation data with HubSpot CRM.', category: 'CRM', status: 'disconnected', version: '3.0.5' },
        { name: 'Stripe', slug: 'stripe', icon: 'fab fa-stripe', description: 'Process payments within the bot.', category: 'Payments', status: 'connected', version: '2.1.0' },
        { name: 'Google Analytics', slug: 'google-analytics', icon: 'fab fa-google', description: 'Track bot engagement events.', category: 'Analytics', status: 'connected', version: '0.9.0' }
    ];

    for (const item of integrations) {
        await prisma.integration.upsert({
            where: { slug: item.slug },
            update: item,
            create: item,
        });
    }

    console.log('Seeded integrations successfully');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
