import { Router } from 'express';
import env from '@/config/env';
import authRoutes from './auth.routes';
import healthRoutes from './health.routes';
import tenantRoutes from './tenant.routes';
import userRoutes from './user.routes';
import roleRoutes from './role.routes';
import invitationRoutes from './invitation.routes';
import planRoutes from './plan.routes';
import llmRoutes from './llm.routes';
import menuRoutes from './menu.routes';
import clientMenuRoutes from './client-menu.routes';
import dashboardRoutes from './dashboard.routes';
import backendRoleRoutes from './backend-role.routes';
import permissionRoutes from './permission.routes';
import paymentGatewayRoutes from './payment-gateway.routes';
import subscriptionRoutes from './subscription.routes';
import companyRoutes from './company.routes';
import emailRoutes from './email.routes';
import channelRoutes from './channel.routes';
import personalityRoutes from './personality.routes';
import knowledgeMasterRoutes from './knowledge-master.routes';
import toneRoutes from './tone.routes';
import integrationRoutes from './integration.routes';

const router = Router();

// Health check (no versioning)
router.use('/health', healthRoutes);

// API routes with versioning
const apiRouter = Router();
apiRouter.use('/auth', authRoutes);
apiRouter.use('/tenants', tenantRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/roles', roleRoutes);
apiRouter.use('/invitations', invitationRoutes);
apiRouter.use('/plans', planRoutes);
apiRouter.use('/llms', llmRoutes);
apiRouter.use('/menus', menuRoutes);
apiRouter.use('/client-menus', clientMenuRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/backend-roles', backendRoleRoutes);
apiRouter.use('/permissions', permissionRoutes); // Backend permissions (from backend menus)
apiRouter.use('/payment-gateways', paymentGatewayRoutes);
apiRouter.use('/subscriptions', subscriptionRoutes);
apiRouter.use('/companies', companyRoutes);
apiRouter.use('/email', emailRoutes);
apiRouter.use('/agent-channels', channelRoutes);
apiRouter.use('/agent-personalities', personalityRoutes);
apiRouter.use('/knowledge-masters', knowledgeMasterRoutes);
apiRouter.use('/tones', toneRoutes);
apiRouter.use('/integrations', integrationRoutes);
// apiRouter.use('/chat', chatRoutes);

router.use(`/api/${env.API_VERSION}`, apiRouter);

export default router;
