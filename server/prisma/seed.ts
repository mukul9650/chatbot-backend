import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { emailTemplatesData } from '../scripts/email-templates-data';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ============================================================================
  // CREATE LLM MASTER
  // ============================================================================
  console.log('🤖 Creating LLM Master...');

  const llms = [
    // OpenAI models
    { name: 'gpt-3.5', displayName: 'GPT-3.5', provider: 'OpenAI', description: 'Fast and efficient model for most tasks', isActive: true, badge: 'Fast & Efficient' },
    { name: 'gpt-3.5-turbo', displayName: 'GPT-3.5 Turbo', provider: 'OpenAI', description: 'Optimized GPT-3.5 for speed', isActive: true, badge: null },
    { name: 'gpt-4', displayName: 'GPT-4', provider: 'OpenAI', description: 'Most capable GPT model for complex tasks', isActive: true, badge: 'Most Capable' },
    { name: 'gpt-4-turbo', displayName: 'GPT-4 Turbo', provider: 'OpenAI', description: 'Faster GPT-4 with improved performance', isActive: true, badge: null },
    { name: 'gpt-4o-mini', displayName: 'GPT-4o Mini', provider: 'OpenAI', description: 'Quick responses for common tasks', isActive: true, badge: 'Budget' },
    { name: 'gpt-4o', displayName: 'GPT-4o', provider: 'OpenAI', description: 'Advanced reasoning and creativity', isActive: true, badge: 'Recommended' },
    { name: 'gpt-4.1-mini', displayName: 'GPT-4.1 Mini', provider: 'OpenAI', description: 'Latest fast model with improved coding', isActive: true, badge: 'Latest' },
    { name: 'gpt-4.1', displayName: 'GPT-4.1', provider: 'OpenAI', description: 'Latest flagship model with strong reasoning', isActive: true, badge: 'Latest' },
    // Anthropic models
    { name: 'claude-3', displayName: 'Claude 3', provider: 'Anthropic', description: 'Long context and detailed analysis', isActive: true, badge: 'Nuanced' },
    { name: 'claude-3-opus', displayName: 'Claude 3 Opus', provider: 'Anthropic', description: 'Most capable Claude 3 model', isActive: true, badge: null },
    { name: 'claude-3-sonnet', displayName: 'Claude 3 Sonnet', provider: 'Anthropic', description: 'Balanced performance and speed', isActive: true, badge: null },
    { name: 'claude-3-5-sonnet-20241022', displayName: 'Claude 3.5 Sonnet', provider: 'Anthropic', description: 'Fast and capable for most tasks', isActive: true, badge: 'Balanced' },
    { name: 'claude-3-5-haiku-20241022', displayName: 'Claude 3.5 Haiku', provider: 'Anthropic', description: 'Fastest Claude model for simple tasks', isActive: true, badge: 'Fast & Cheap' },
    { name: 'claude-sonnet-4-20250514', displayName: 'Claude Sonnet 4', provider: 'Anthropic', description: 'Best balance of speed and intelligence', isActive: true, badge: 'Recommended' },
    // Google models
    { name: 'gemini-pro', displayName: 'Gemini Pro', provider: 'Google', description: 'Google\'s advanced AI model', isActive: true, badge: null },
  ];

  for (const llm of llms) {
    await prisma.lLM.upsert({
      where: { name: llm.name },
      update: llm,
      create: llm
    });
  }

  console.log(`✅ Created ${llms.length} LLMs`);

  // ============================================================================
  // CREATE MENU MASTER
  // ============================================================================
  console.log('📋 Creating Menu Master...');

  // Create parent menus first
  const dashboardMenu = await prisma.menu.upsert({
    where: { name: 'dashboard' },
    update: {},
    create: {
      name: 'dashboard',
      displayName: 'Dashboard',
      route: '/dashboard',
      icon: 'dashboard',
      order: 1,
      isActive: true
    }
  });

  const settingsMenu = await prisma.menu.upsert({
    where: { name: 'settings' },
    update: {},
    create: {
      name: 'settings',
      displayName: 'Settings',
      route: null, // Parent menu, no direct route
      icon: 'settings',
      order: 10,
      isActive: true
    }
  });

  // Create child menus
  await prisma.menu.upsert({
    where: { name: 'tenants' },
    update: {},
    create: {
      name: 'tenants',
      displayName: 'Tenants',
      route: '/tenants',
      icon: 'business',
      parentId: null,
      order: 2,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'plans' },
    update: {},
    create: {
      name: 'plans',
      displayName: 'Plans',
      route: '/plan',
      icon: 'card_membership',
      parentId: null,
      order: 3,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'llm' },
    update: {},
    create: {
      name: 'llm',
      displayName: 'LLM',
      route: '/llm',
      icon: 'smart_toy',
      parentId: null,
      order: 4,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'user-settings' },
    update: {},
    create: {
      name: 'user-settings',
      displayName: 'User Settings',
      route: '/user-settings',
      icon: 'person',
      parentId: settingsMenu.id,
      order: 1,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'change-password' },
    update: {},
    create: {
      name: 'change-password',
      displayName: 'Change Password',
      route: '/change-password',
      icon: 'lock',
      parentId: settingsMenu.id,
      order: 2,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'users' },
    update: {},
    create: {
      name: 'users',
      displayName: 'Users',
      route: '/users',
      icon: 'people',
      parentId: settingsMenu.id,
      order: 3,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'roles' },
    update: {},
    create: {
      name: 'roles',
      displayName: 'Tenant Roles',
      route: '/roles',
      icon: 'security',
      parentId: settingsMenu.id,
      order: 4,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'backend-roles' },
    update: {},
    create: {
      name: 'backend-roles',
      displayName: 'Backend Roles',
      route: '/backend-roles',
      icon: 'admin_panel_settings',
      parentId: settingsMenu.id,
      order: 5,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'client' },
    update: {},
    create: {
      name: 'client',
      displayName: 'Client',
      route: '/client',
      icon: 'person_add',
      parentId: null,
      order: 6,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'menu' },
    update: {},
    create: {
      name: 'menu',
      displayName: 'Menu',
      route: '/menu',
      icon: 'menu',
      parentId: settingsMenu.id,
      order: 6,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'client-menu' },
    update: {},
    create: {
      name: 'client-menu',
      displayName: 'Client Menu',
      route: '/client-menu',
      icon: 'restaurant_menu',
      parentId: settingsMenu.id,
      order: 7,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'company' },
    update: {},
    create: {
      name: 'company',
      displayName: 'Company Settings',
      route: '/company',
      icon: 'business',
      parentId: settingsMenu.id,
      order: 8,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'payment-gateway' },
    update: {},
    create: {
      name: 'payment-gateway',
      displayName: 'Payment Gateway',
      route: '/payment-gateway',
      icon: 'payments',
      parentId: settingsMenu.id,
      order: 9,
      isActive: true
    }
  });

  await prisma.menu.upsert({
    where: { name: 'email-templates' },
    update: {},
    create: {
      name: 'email-templates',
      displayName: 'Template Master',
      route: '/email-templates',
      icon: 'mail',
      parentId: settingsMenu.id,
      order: 10,
      isActive: true
    }
  });

  console.log('✅ Created Menu Master with hierarchical structure');

  // ============================================================================
  // CREATE SUBSCRIPTION PLANS
  // ============================================================================
  console.log('📦 Creating subscription plans...');

  const plans = [
    {
      name: 'free',
      displayName: 'Free Plan',
      description: 'Perfect for getting started — try the platform risk-free',
      price: 0,
      yearlyPrice: 0,
      currency: 'INR',
      interval: 'monthly',
      maxUsers: 1,
      maxStorage: 100, // 100 MB
      isActive: true,
      maxConversationsPerMonth: 50,
      maxMessagesPerConversation: 30,
      maxDocuments: 5,
      allowedAiModels: ["gpt-4o-mini"],
      customBranding: 'None',
      analyticsLevel: 'None',
      apiAccess: false,
      features: {
        maxAgents: 1,
        ragCostTier: 'basic',
        watermark: true,
        hitl: false,
        chunkEnrichment: false,
      },
    },
    {
      name: 'starter',
      displayName: 'Starter Plan',
      description: 'For small businesses and startups',
      price: 999,
      yearlyPrice: 799,
      currency: 'INR',
      interval: 'monthly',
      maxUsers: 3,
      maxStorage: 1000, // 1 GB
      isActive: true,
      maxConversationsPerMonth: 500,
      maxMessagesPerConversation: 100,
      maxDocuments: 20,
      analyticsLevel: 'Basic',
      allowedAiModels: ["gpt-4o-mini", "gpt-4o"],
      customBranding: 'Basic',
      apiAccess: false,
      features: {
        maxAgents: 3,
        ragCostTier: 'standard',
        watermark: false,
        hitl: false,
        chunkEnrichment: false,
      },
    },
    {
      name: 'professional',
      displayName: 'Professional Plan',
      description: 'For growing businesses and agencies',
      price: 2999,
      yearlyPrice: 2499,
      currency: 'INR',
      interval: 'monthly',
      maxUsers: 10,
      maxStorage: 10000, // 10 GB
      isActive: true,
      maxConversationsPerMonth: 3000,
      maxMessagesPerConversation: -1,
      maxDocuments: -1,
      apiAccess: true,
      customIntegrations: true,
      analyticsLevel: 'Advanced',
      customBranding: 'Full',
      webhooks: true,
      allowedAiModels: ["All"],
      features: {
        maxAgents: 10,
        ragCostTier: 'premium',
        watermark: false,
        hitl: true,
        chunkEnrichment: true,
        retrievalMetrics: true,
      },
    },
    {
      name: 'enterprise',
      displayName: 'Enterprise Plan',
      description: 'For large organizations and call centers',
      price: 9999,
      yearlyPrice: 7999,
      currency: 'INR',
      interval: 'monthly',
      maxUsers: -1,
      maxStorage: -1,
      isActive: true,
      maxConversationsPerMonth: -1,
      maxMessagesPerConversation: -1,
      maxDocuments: -1,
      apiAccess: true,
      customIntegrations: true,
      sso: true,
      customDomain: true,
      analyticsLevel: 'Advanced',
      customBranding: 'Full',
      webhooks: true,
      sla: true,
      compliance: true,
      allowedAiModels: ["All"],
      features: {
        maxAgents: -1,
        ragCostTier: 'premium',
        watermark: false,
        hitl: true,
        chunkEnrichment: true,
        retrievalMetrics: true,
        whiteLabel: true,
        dedicatedSupport: true,
        customModels: true,
      },
    },
  ];

  for (const planData of plans) {
    const plan = await prisma.plan.upsert({
      where: { name: planData.name },
      update: planData,
      create: planData,
    });
    console.log(`✅ Created/Updated plan: ${plan.displayName}`);
  }

  // ============================================================================
  // CREATE PERMISSIONS
  // ============================================================================
  console.log('🔐 Creating permissions...');

  const permissions = [
    // Dashboard permissions
    { name: 'dashboard.view', description: 'View dashboard', resource: 'dashboard', action: 'view' },

    // Tenant permissions
    { name: 'tenant.view', description: 'View tenants', resource: 'tenant', action: 'view' },
    { name: 'tenant.create', description: 'Create tenants', resource: 'tenant', action: 'create' },
    { name: 'tenant.edit', description: 'Edit tenants', resource: 'tenant', action: 'edit' },
    { name: 'tenant.delete', description: 'Delete tenants', resource: 'tenant', action: 'delete' },

    // User management permissions
    { name: 'user.view', description: 'View users', resource: 'user', action: 'view' },
    { name: 'user.create', description: 'Add/Invite users', resource: 'user', action: 'create' },
    { name: 'user.edit', description: 'Edit users', resource: 'user', action: 'edit' },
    { name: 'user.delete', description: 'Remove users', resource: 'user', action: 'delete' },

    // Role management permissions
    { name: 'role.view', description: 'View roles', resource: 'role', action: 'view' },
    { name: 'role.create', description: 'Create roles', resource: 'role', action: 'create' },
    { name: 'role.edit', description: 'Edit roles', resource: 'role', action: 'edit' },
    { name: 'role.delete', description: 'Delete roles', resource: 'role', action: 'delete' },

    // Plan permissions
    { name: 'plan.view', description: 'View plans', resource: 'plan', action: 'view' },
    { name: 'plan.create', description: 'Create plans', resource: 'plan', action: 'create' },
    { name: 'plan.edit', description: 'Edit plans', resource: 'plan', action: 'edit' },
    { name: 'plan.delete', description: 'Delete plans', resource: 'plan', action: 'delete' },

    // LLM permissions
    { name: 'llm.view', description: 'View LLMs', resource: 'llm', action: 'view' },
    { name: 'llm.create', description: 'Create LLMs', resource: 'llm', action: 'create' },
    { name: 'llm.edit', description: 'Edit LLMs', resource: 'llm', action: 'edit' },
    { name: 'llm.delete', description: 'Delete LLMs', resource: 'llm', action: 'delete' },

    // Menu permissions
    { name: 'menu.view', description: 'View menus', resource: 'menu', action: 'view' },
    { name: 'menu.create', description: 'Create menus', resource: 'menu', action: 'create' },
    { name: 'menu.edit', description: 'Edit menus', resource: 'menu', action: 'edit' },
    { name: 'menu.delete', description: 'Delete menus', resource: 'menu', action: 'delete' },

    // Settings permissions
    { name: 'settings.view', description: 'View settings', resource: 'settings', action: 'view' },
    { name: 'settings.edit', description: 'Edit settings', resource: 'settings', action: 'edit' },

    // Billing permissions
    { name: 'billing.view', description: 'View billing', resource: 'billing', action: 'view' },
    { name: 'billing.edit', description: 'Edit billing', resource: 'billing', action: 'edit' },
    { name: 'billing.manage', description: 'Manage subscriptions', resource: 'billing', action: 'manage' },

    // Payment Gateway permissions
    { name: 'payment-gateway.view', description: 'View payment gateway', resource: 'payment-gateway', action: 'view' },
    { name: 'payment-gateway.create', description: 'Create payment gateway', resource: 'payment-gateway', action: 'create' },
    { name: 'payment-gateway.edit', description: 'Edit payment gateway', resource: 'payment-gateway', action: 'edit' },
    { name: 'payment-gateway.delete', description: 'Delete payment gateway', resource: 'payment-gateway', action: 'delete' },

    // Chat/Message permissions (Legacy/Other)
    { name: 'chat.create', description: 'Create new chats', resource: 'chat', action: 'create' },
    { name: 'chat.view', description: 'View chats', resource: 'chat', action: 'view' },
    { name: 'chat.edit', description: 'Edit chats', resource: 'chat', action: 'edit' },
    { name: 'chat.delete', description: 'Delete chats', resource: 'chat', action: 'delete' },
  ];

  for (const permData of permissions) {
    const permission = await prisma.permission.upsert({
      where: { name: permData.name },
      update: permData,
      create: permData,
    });
    console.log(`✅ Created/Updated permission: ${permission.name}`);
  }

  // ============================================================================
  // CREATE SYSTEM BACKEND ROLES
  // ============================================================================
  console.log('🛡️ Creating system backend roles...');

  const systemBackendRoles = [
    { name: 'SUPER_ADMIN', description: 'Full platform access' },
    { name: 'ADMIN', description: 'Platform administration' },
    { name: 'SUPPORT', description: 'Technical support' },
    { name: 'FINANCE', description: 'Billing and financial management' },
    { name: 'SECURITY', description: 'Security and audit access' },
  ];

  let superAdminRoleId = '';

  for (const roleData of systemBackendRoles) {
    const role = await (prisma as any).backendRole.upsert({
      where: { name: roleData.name },
      update: roleData,
      create: {
        ...roleData,
        isSystem: true
      }
    });

    if (role.name === 'SUPER_ADMIN') superAdminRoleId = role.id;
  }
  console.log(`✅ Created ${systemBackendRoles.length} system backend roles`);

  // ============================================================================
  // CREATE ADMIN USER
  // ============================================================================
  console.log('👤 Creating platform admin user...');

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@platform.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';

  const existingAdmin = await (prisma as any).adminUser.findUnique({
    where: { email: adminEmail }
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    await (prisma as any).adminUser.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        name: 'Platform Administrator',
        backendRoleId: superAdminRoleId,
        isActive: true,
      }
    });

    console.log('✅ Created platform admin user:', adminEmail);
  } else {
    console.log('ℹ️  Platform admin user already exists');
  }

  // ============================================================================
  // CREATE PAYMENT GATEWAYS
  // ============================================================================
  console.log('💳 Creating payment gateways...');

  const paymentGateways = [
    {
      name: 'Stripe Global',
      slug: 'stripe-global',
      config: {
        publicKey: 'pk_test_sample',
        secretKey: 'sk_test_sample',
        webhookSecret: 'whsec_sample'
      },
      isActive: true
    },
    {
      name: 'PayPal Standard',
      slug: 'paypal-standard',
      config: {
        clientId: 'client_id_sample',
        clientSecret: 'client_secret_sample',
        mode: 'sandbox'
      },
      isActive: false
    }
  ];

  for (const gatewayData of paymentGateways) {
    await prisma.paymentGateway.upsert({
      where: { slug: gatewayData.slug },
      update: gatewayData,
      create: gatewayData,
    });
    console.log(`✅ Created/Updated payment gateway: ${gatewayData.name}`);
  }

  // ============================================================================
  // EMAIL TEMPLATES (invite, onboarding, plan expiry, etc.)
  // ============================================================================
  const db = prisma as any;
  if (db.emailTemplate) {
    console.log('📧 Creating Email Templates...');
    for (const t of emailTemplatesData) {
      await db.emailTemplate.upsert({
        where: { key: t.key },
        update: {
          name: t.name,
          description: t.description,
          subject: t.subject,
          bodyHtml: t.bodyHtml,
          bodyText: t.bodyText,
          variableNames: t.variableNames,
        },
        create: {
          key: t.key,
          name: t.name,
          description: t.description,
          subject: t.subject,
          bodyHtml: t.bodyHtml,
          bodyText: t.bodyText,
          variableNames: t.variableNames,
          isActive: true,
        },
      });
      console.log(`   ✅ ${t.key}`);
    }
  }

  console.log('✨ Seeding completed!');
  console.log('\n📝 Summary:');
  console.log(`   - ${plans.length} subscription plans created`);
  console.log(`   - ${paymentGateways.length} payment gateways synchronized`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
