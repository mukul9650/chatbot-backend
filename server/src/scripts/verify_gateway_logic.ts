import prisma from '../src/config/database';
import paymentGatewayService from '../src/services/payment-gateway.service';

async function verify() {
    console.log('🔍 Starting verification of Single Active Gateway logic...');

    // 1. Get initial state
    const gateways = await paymentGatewayService.findAll();
    const activeGateways = gateways.filter(g => g.isActive);
    console.log(`Current active gateways: ${activeGateways.map(g => g.name).join(', ')}`);

    // 2. Find an inactive gateway and activate it
    const inactive = gateways.find(g => !g.isActive);
    if (!inactive) {
        console.log('Creating a new inactive gateway for testing...');
        await paymentGatewayService.create({
            name: 'Test Gateway',
            slug: 'test-gateway',
            config: {},
            isActive: false
        });
    }

    const gatewayToActivate = gateways.find(g => !g.isActive) ||
        (await paymentGatewayService.findAll()).find(g => !g.isActive);

    if (gatewayToActivate) {
        console.log(`🚀 Activating: ${gatewayToActivate.name}`);
        await paymentGatewayService.update(gatewayToActivate.id, { isActive: true });

        // 3. Verify state
        const updatedGateways = await paymentGatewayService.findAll();
        const nowActive = updatedGateways.filter(g => g.isActive);

        console.log(`Active gateways after update: ${nowActive.map(g => g.name).join(', ')}`);

        if (nowActive.length === 1 && nowActive[0].id === gatewayToActivate.id) {
            console.log('✅ PASS: Only one gateway is active, and it is the one we precisely enabled.');
        } else {
            console.log('❌ FAIL: Multiple gateways are active or the wrong one is active.');
        }
    } else {
        console.log('⚠️ Could not find or create an inactive gateway to test activation.');
    }
}

verify().catch(console.error).finally(() => process.exit());
