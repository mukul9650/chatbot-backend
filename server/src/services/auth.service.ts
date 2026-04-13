import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '@/config/env';
import prisma from '@/config/database';
import { UnauthorizedError, ConflictError, BadRequestError } from '@/utils/errors';
import * as emailService from '@/services/email.service';
import { logger } from '@/utils/logger';

export interface RegisterData {
  email: string;
  password: string;
  name?: string;
  tenantName: string; // Organization/Company name
  tenantSlug?: string; // Optional custom slug
  settings?: Record<string, unknown>; // Optional initial settings
}

export interface LoginData {
  email: string;
  password: string;
  tenantSlug?: string; // Optional: for subdomain-based routing
}

export interface TokenPayload {
  id: string;
  email: string;
  tenantId?: string;
  roleIds?: string[];
  isAdmin?: boolean;
}

class AuthService {
  /**
   * Ensure tenant_permission table is populated from client_menus so new Owner roles get all permissions.
   * Safe to call repeatedly (upserts).
   */
  private async syncTenantPermissionsFromClientMenus(): Promise<void> {
    const rootMenus = await (prisma as any).clientMenu.findMany({
      where: { parentId: null, isActive: true },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
          include: {
            children: {
              where: { isActive: true },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
      orderBy: { order: 'asc' },
    });

    const menuNameToResource = (name: string) =>
      name.replace(/-/g, '_').replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');
    const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

    const perms: { name: string; description: string; resource: string; action: string }[] = [];
    const processMenu = (menu: any) => {
      if (!menu.isActive) return;
      const resource = menuNameToResource(menu.name);
      ['create', 'read', 'update', 'delete'].forEach((action) => {
        perms.push({
          name: `${resource}.${action}`,
          description: `${capitalize(action)} ${menu.displayName}`,
          resource,
          action,
        });
      });
      (menu.children || []).forEach(processMenu);
    };
    rootMenus.forEach(processMenu);

    await Promise.all(
      perms.map((p) =>
        (prisma as any).tenantPermission.upsert({
          where: { name: p.name },
          update: { description: p.description, resource: p.resource, action: p.action },
          create: p,
        })
      )
    );
  }

  /**
   * Register a new user and create their tenant (organization)
   * This is the initial registration flow for SaaS multi-tenant architecture
   */
  async register(data: RegisterData) {
    const { email, password, name, tenantName, tenantSlug, settings } = data;

    // Ensure tenant_permission is populated so Owner role gets all permissions
    await this.syncTenantPermissionsFromClientMenus().catch(() => { });

    // Generate tenant slug if not provided
    const slug = tenantSlug || this.generateSlug(tenantName);

    // Check if tenant slug already exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { slug },
    });

    if (existingTenant) {
      throw new ConflictError('Organization name is already taken. Please choose a different name.');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create tenant and user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create the tenant (organization)
      const tenant = await tx.tenant.create({
        data: {
          name: tenantName,
          slug,
          settings: {
            theme: 'default',
            features: {},
            contactEmail: (settings?.contactEmail as string) || email.toLowerCase(),
            phone: (settings?.phone as string) || '',
            address: (settings?.address as string) || '',
            billing: {
              billingEmail: (settings?.billing as any)?.billingEmail || email.toLowerCase(),
              taxId: (settings?.billing as any)?.taxId || '',
            },
            ...(settings || {}),
          },
        },
      });

      // 2. Check if email already exists in this tenant (shouldn't happen for new tenant, but check anyway)
      const existingTenantUser = await tx.tenantUser.findUnique({
        where: {
          tenantId_email: {
            tenantId: tenant.id,
            email: email.toLowerCase(),
          },
        },
      });

      if (existingTenantUser) {
        throw new ConflictError('User with this email already exists in this organization');
      }

      // 3. Create the tenant user directly linked to tenant
      const tenantUser = await tx.tenantUser.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          name: name || email.split('@')[0],
          tenantId: tenant.id,
        },
      });

      // 4. Get or create default "Owner" role for the tenant
      let ownerRole = await tx.role.findFirst({
        where: {
          tenantId: tenant.id,
          name: 'Owner',
        },
      });

      if (!ownerRole) {
        ownerRole = await tx.role.create({
          data: {
            tenantId: tenant.id,
            name: 'Owner',
            description: 'Full access to all features',
            isSystem: true,
          },
        });

        // 4a. Assign ALL tenant permissions to Owner role by default
        // Fetch all tenant permissions (from client menus)
        const allTenantPermissions = await (tx as any).tenantPermission.findMany({
          select: { id: true },
        });

        if (allTenantPermissions.length > 0 && ownerRole) {
          await (tx as any).rolePermission.createMany({
            data: allTenantPermissions.map((perm: any) => ({
              roleId: ownerRole!.id,
              tenantPermissionId: perm.id,
            })),
          });
        }
      }

      // 5. Assign Owner role to the user
      await tx.userRole.create({
        data: {
          tenantUserId: tenantUser.id,
          roleId: ownerRole.id,
        },
      });

      // 6. Create default subscription (free plan; DB plan names are lowercase)
      const freePlan = await tx.plan.findUnique({
        where: { name: 'free' },
      });

      if (freePlan) {
        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 14); // 14-day trial

        const subscription = await tx.tenantSubscription.create({
          data: {
            tenantId: tenant.id,
            planId: freePlan.id,
            status: 'ACTIVE', // Free Plan is immediately active
            currentPeriodStart: new Date(),
            currentPeriodEnd: trialEndsAt,
            trialEndsAt,
          },
        });

        await tx.tenantSubscriptionHistory.create({
          data: {
            tenantId: tenant.id,
            subscriptionId: subscription.id,
            planId: freePlan.id,
            action: 'CREATED',
            metadata: { source: 'SELF_SIGNUP', planName: freePlan.displayName ?? freePlan.name },
          },
        });
      }

      return { user: { id: tenantUser.id, email: tenantUser.email, name: tenantUser.name }, tenant, tenantUser, role: ownerRole };
    });

    // Generate tokens with tenant context
    const tokens = this.generateTokens({
      id: result.tenantUser.id,
      email: result.tenantUser.email,
      tenantId: result.tenant.id,
      roleIds: [result.role.id],
    });

    // Create session
    await this.createSession(result.tenantUser.id, tokens.refreshToken, false);

    // Send onboarding email (do not block register on failure)
    this.sendOnboardingAfterRegister(result.tenant.id, result.tenant.name, result.tenantUser.email, result.tenantUser.name).catch((err) => {
      logger.warn('Onboarding email failed after register', { tenantId: result.tenant.id, error: err });
    });

    return {
      user: {
        id: result.tenantUser.id,
        email: result.tenantUser.email,
        name: result.tenantUser.name,
        createdAt: result.tenantUser.createdAt,
      },
      tenant: {
        id: result.tenant.id,
        name: result.tenant.name,
        slug: result.tenant.slug,
      },
      ...tokens,
    };
  }

  /** Send onboarding_client email after new tenant registration. */
  private async sendOnboardingAfterRegister(tenantId: string, tenantName: string, to: string, recipientName: string | null): Promise<void> {
    const subscription = await prisma.tenantSubscription.findFirst({
      where: { tenantId },
      include: { plan: true },
    });
    const planName = subscription?.plan?.displayName ?? subscription?.plan?.name ?? 'Free';
    const planStartDate = subscription?.currentPeriodStart ? subscription.currentPeriodStart.toLocaleDateString() : '';
    const planEndDate = subscription?.currentPeriodEnd ? subscription.currentPeriodEnd.toLocaleDateString() : '';
    const loginUrl = emailService.getDefaultLoginUrl();
    const supportEmail = await emailService.getDefaultSupportEmail();
    await emailService.sendOnboardingEmail(to, {
      tenantName,
      recipientName: recipientName || to.split('@')[0],
      planName,
      planStartDate,
      planEndDate,
      loginUrl,
      supportEmail,
    }, { tenantId, metadata: { trigger: 'register' } });
  }

  /**
   * Login user - supports both platform admins and tenant users
   */
  async login(data: LoginData) {
    const { email, password, tenantSlug } = data;
    const normalizedEmail = email.toLowerCase();

    // 1. Try AdminUser first (CRM admin login)
    const admin = await (prisma as any).adminUser.findUnique({
      where: { email: normalizedEmail },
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
      },
    });

    if (admin) {
      const isPasswordValid = await bcrypt.compare(password, admin.password);
      if (!isPasswordValid) {
        throw new UnauthorizedError('Invalid email or password');
      }
      if (!admin.isActive) {
        throw new UnauthorizedError('Your admin account is inactive');
      }

      await (prisma as any).adminUser.update({
        where: { id: admin.id },
        data: { lastLoginAt: new Date() },
      });

      const flattenedPermissions = admin.backendRole?.backendRolePermissions?.map((rp: any) => ({
        id: rp.permission.id,
        name: rp.permission.name,
        resource: rp.permission.resource,
        action: rp.permission.action
      })) || [];

      const tokens = this.generateTokens({
        id: admin.id,
        email: admin.email,
        tenantId: '',
        roleIds: [],
        isAdmin: true,
      });

      await this.createSession(admin.id, tokens.refreshToken, true);

      return {
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
        },
        admin: {
          role: admin.backendRole?.name,
          permissions: flattenedPermissions,
        },
        isAdmin: true,
        ...tokens,
      };
    }

    // 2. Try TenantUser (tenant portal login)
    let tenantUser: any = null;

    if (tenantSlug) {
      const tenant = await prisma.tenant.findUnique({
        where: { slug: tenantSlug.trim().toLowerCase() },
      });
      if (tenant) {
        tenantUser = await prisma.tenantUser.findUnique({
          where: {
            tenantId_email: { tenantId: tenant.id, email: normalizedEmail },
          },
          include: {
            tenant: true,
            userRoles: { select: { roleId: true } },
          },
        });
      }
    } else {
      const matches = await prisma.tenantUser.findMany({
        where: { email: normalizedEmail },
        include: {
          tenant: true,
          userRoles: { select: { roleId: true } },
        },
      });
      if (matches.length === 0) {
        throw new UnauthorizedError('Invalid email or password');
      }
      if (matches.length > 1) {
        throw new UnauthorizedError(
          'Multiple accounts found. Please specify your organization (e.g. use the organization slug on the login page).'
        );
      }
      tenantUser = matches[0];
    }

    if (!tenantUser) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, tenantUser.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!tenantUser.isActive) {
      throw new UnauthorizedError('Your account is inactive');
    }

    const tenant = tenantUser.tenant;
    if (!tenant?.isActive) {
      throw new UnauthorizedError('This organization is inactive. Please contact support.');
    }

    const roleIds = tenantUser.userRoles?.map((ur: any) => ur.roleId) || [];

    const isFirstLogin = !tenantUser.lastLoginAt;
    if (isFirstLogin) {
      emailService.getDefaultSupportEmail().then((supportEmail) =>
        emailService.sendWelcomeAfterSignupEmail(tenantUser.email, {
          tenantName: tenant.name,
          recipientName: tenantUser.name || tenantUser.email.split('@')[0],
          loginUrl: emailService.getDefaultLoginUrl(),
          supportEmail,
        }, { tenantId: tenant.id, metadata: { trigger: 'first_login' } })
      ).catch((err) => logger.warn('Welcome email failed on first login', { userId: tenantUser.id, error: err }));
    }

    await prisma.tenantUser.update({
      where: { id: tenantUser.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = this.generateTokens({
      id: tenantUser.id,
      email: tenantUser.email,
      tenantId: tenant.id,
      roleIds,
    });

    await this.createSession(tenantUser.id, tokens.refreshToken, false);

    return {
      user: {
        id: tenantUser.id,
        email: tenantUser.email,
        name: tenantUser.name,
        createdAt: tenantUser.createdAt,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      },
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as TokenPayload;

      // Verify session is still valid
      const session = await prisma.session.findUnique({
        where: { refreshToken },
      });

      if (!session || session.status !== 'ACTIVE' || session.expiresAt < new Date()) {
        throw new UnauthorizedError('Session expired or invalid');
      }

      let tokens;

      if (decoded.isAdmin) {
        const admin = await (prisma as any).adminUser.findUnique({
          where: { id: decoded.id },
        });

        if (!admin || !admin.isActive) {
          throw new UnauthorizedError('Admin account not found or inactive');
        }

        tokens = this.generateTokens({
          id: admin.id,
          email: admin.email,
          tenantId: '',
          roleIds: [],
          isAdmin: true,
        });
      } else {
        // Tenant user refresh
        const tenantUser = await prisma.tenantUser.findUnique({
          where: { id: decoded.id },
          include: { userRoles: { select: { roleId: true } } },
        });

        if (!tenantUser || !tenantUser.isActive) {
          throw new UnauthorizedError('Account not found or inactive');
        }

        const roleIds = tenantUser.userRoles?.map((ur: any) => ur.roleId) || [];

        tokens = this.generateTokens({
          id: tenantUser.id,
          email: tenantUser.email,
          tenantId: tenantUser.tenantId,
          roleIds,
        });
      }

      // Update session with new refresh token
      await prisma.session.update({
        where: { id: session.id },
        data: {
          refreshToken: tokens.refreshToken,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        },
      });

      return tokens;
    } catch (error) {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }

  /**
   * Create a session record for the user
   */
  private async createSession(userId: string, refreshToken: string, isAdmin: boolean = false, ipAddress?: string, userAgent?: string) {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

    await prisma.session.create({
      data: {
        tenantUserId: isAdmin ? undefined : userId,
        adminUserId: isAdmin ? userId : undefined,
        token: refreshToken, // Using refresh token as session token
        refreshToken,
        status: 'ACTIVE',
        expiresAt,
        ipAddress,
        userAgent,
      },
    });
  }

  /**
   * Generate slug from tenant name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '') // Remove special characters
      .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
      .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
  }

  private generateTokens(payload: TokenPayload) {
    const accessToken = jwt.sign(payload, env.JWT_SECRET as string, {
      expiresIn: env.JWT_EXPIRES_IN as any,
    });

    const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET as string, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
    });

    return {
      accessToken,
      refreshToken,
    };
  }

  /**
   * Request password reset for a tenant user. Sends password_reset email with link.
   * If email exists in multiple tenants, tenantSlug is required.
   */
  async requestPasswordReset(data: { email: string; tenantSlug?: string }) {
    const email = data.email.toLowerCase().trim();
    type UserRow = { id: string; name: string | null; email: string; tenantId: string; tenant: { name: string } };
    let tenantUser: UserRow | null = null;

    if (data.tenantSlug) {
      const tenant = await prisma.tenant.findFirst({
        where: { OR: [{ slug: data.tenantSlug }, { subdomain: data.tenantSlug }], isActive: true },
      });
      if (!tenant) throw new BadRequestError('Organization not found');
      tenantUser = await prisma.tenantUser.findUnique({
        where: { tenantId_email: { tenantId: tenant.id, email } },
        select: { id: true, name: true, email: true, tenantId: true, tenant: { select: { name: true } } },
      });
    } else {
      const users = await prisma.tenantUser.findMany({
        where: { email, isActive: true, tenant: { isActive: true } },
        select: { id: true, name: true, email: true, tenantId: true, tenant: { select: { name: true } } },
      });
      if (users.length === 0) {
        return { message: 'If an account exists, you will receive a reset link shortly.' };
      }
      if (users.length > 1) {
        throw new BadRequestError('Please specify your organization (tenant slug) to reset password.');
      }
      tenantUser = users[0];
    }

    if (!tenantUser) {
      return { message: 'If an account exists, you will receive a reset link shortly.' };
    }

    const crypto = await import('crypto');
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await (prisma as any).passwordResetToken.deleteMany({ where: { tenantUserId: tenantUser.id } });
    await (prisma as any).passwordResetToken.create({
      data: { tenantUserId: tenantUser.id, tokenHash, expiresAt },
    });

    const resetLink = emailService.getDefaultResetPasswordUrl(rawToken);
    const expiresAtLabel = '1 hour';
    const supportEmail = await emailService.getDefaultSupportEmail();
    await emailService.sendPasswordResetEmail(tenantUser.email, {
      tenantName: tenantUser.tenant.name,
      recipientName: tenantUser.name || tenantUser.email.split('@')[0],
      resetLink,
      expiresAt: expiresAtLabel,
      supportEmail,
    }, { tenantId: tenantUser.tenantId, metadata: { trigger: 'forgot_password' } });

    return { message: 'If an account exists, you will receive a reset link shortly.' };
  }

  /**
   * Reset password using token from email link.
   */
  async resetPassword(data: { token: string; newPassword: string }) {
    const crypto = await import('crypto');
    const tokenHash = crypto.createHash('sha256').update(data.token.trim()).digest('hex');
    const now = new Date();

    const record = await (prisma as any).passwordResetToken.findFirst({
      where: { tokenHash, expiresAt: { gt: now } },
      include: { tenantUser: { include: { tenant: true } } },
    });

    if (!record?.tenantUser) {
      throw new BadRequestError('Invalid or expired reset link. Please request a new one.');
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 12);
    await prisma.tenantUser.update({
      where: { id: record.tenantUserId },
      data: { password: hashedPassword, updatedAt: now },
    });
    await (prisma as any).passwordResetToken.deleteMany({ where: { tenantUserId: record.tenantUserId } });

    return { message: 'Password has been reset. You can now log in.' };
  }
}

export default new AuthService();
