import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { CompanyComponent } from './pages/company/company.component';
import { ClientComponent } from './pages/client/client.component';
import { TenantsComponent } from './pages/tenants/tenants.component';
import { PlanComponent } from './pages/plan/plan.component';
import { MenuComponent } from './pages/menu/menu.component';
import { ClientMenuComponent } from './pages/client-menu/client-menu.component';
import { UserSettingsComponent } from './pages/user-settings/user-settings.component';
import { ChangePasswordComponent } from './pages/change-password/change-password.component';
import { LLMComponent } from './pages/llm/llm.component';
import { RolesComponent } from './pages/roles/roles.component';
import { BackendRolesComponent } from './pages/backend-roles/backend-roles.component';
import { UsersComponent } from './pages/users/users-list/users-list.component';
import { PaymentGatewayComponent } from './pages/payment-gateway/payment-gateway.component';
import { EmailTemplatesComponent } from './pages/email-templates/email-templates.component';
import { EmailLogsComponent } from './pages/email-logs/email-logs.component';
import { ChannelComponent } from './pages/channel/channel.component';
import { PersonalityComponent } from './pages/personality/personality.component';
import { KnowledgeTypeComponent } from './pages/knowledge-type/knowledge-type.component';
import { IntegrationComponent } from './pages/integration/integration.component';

export const routes: Routes = [
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
    { path: 'login', component: LoginComponent },
    {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [authGuard]
    },
    {
        path: 'client',
        component: ClientComponent,
        canActivate: [authGuard]
    },
    {
        path: 'company',
        component: CompanyComponent,
        canActivate: [authGuard]
    },
    {
        path: 'tenants',
        component: TenantsComponent,
        canActivate: [authGuard]
    },
    {
        path: 'plan',
        component: PlanComponent,
        canActivate: [authGuard]
    },
    {
        path: 'menu',
        component: MenuComponent,
        canActivate: [authGuard]
    },
    {
        path: 'client-menu',
        component: ClientMenuComponent,
        canActivate: [authGuard]
    },
    {
        path: 'user-settings',
        component: UserSettingsComponent,
        canActivate: [authGuard]
    },
    {
        path: 'change-password',
        component: ChangePasswordComponent,
        canActivate: [authGuard]
    },
    {
        path: 'llm',
        component: LLMComponent,
        canActivate: [authGuard]
    },

    {
        path: 'roles',
        component: RolesComponent,
        canActivate: [authGuard]
    },
    {
        path: 'backend-roles',
        component: BackendRolesComponent,
        canActivate: [authGuard]
    },
    {
        path: 'users',
        component: UsersComponent,
        canActivate: [authGuard]
    },
    {
        path: 'payment-gateway',
        component: PaymentGatewayComponent,
        canActivate: [authGuard]
    },
    {
        path: 'email-templates',
        component: EmailTemplatesComponent,
        canActivate: [authGuard]
    },
    {
        path: 'email-logs',
        component: EmailLogsComponent,
        canActivate: [authGuard]
    },
    {
        path: 'channels',
        component: ChannelComponent,
        canActivate: [authGuard]
    },
    {
        path: 'personalities',
        component: PersonalityComponent,
        canActivate: [authGuard]
    },
    {
        path: 'knowledge-types',
        component: KnowledgeTypeComponent,
        canActivate: [authGuard]
    },
    {
        path: 'integrations',
        component: IntegrationComponent,
        canActivate: [authGuard]
    },

    { path: '**', redirectTo: '/login' }
];
