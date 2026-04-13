import { Request, Response, NextFunction } from 'express';
import prisma from '@/config/database';
import { sendSuccess } from '@/utils/response';

function startOfCurrentMonth(d = new Date()): Date {
    return new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
}

function startOfPreviousMonth(d = new Date()): Date {
    return new Date(d.getFullYear(), d.getMonth() - 1, 1, 0, 0, 0, 0);
}

/** Month-over-month % change for “this period vs last period” counters */
function formatPctChange(current: number, previous: number): { change: string; trend: 'up' | 'down' } {
    if (previous <= 0 && current <= 0) {
        return { change: '0%', trend: 'up' };
    }
    if (previous <= 0) {
        return { change: current > 0 ? '+100%' : '0%', trend: 'up' };
    }
    const pct = ((current - previous) / previous) * 100;
    const trend = pct >= 0 ? 'up' : 'down';
    const sign = pct >= 0 ? '+' : '';
    return { change: `${sign}${pct.toFixed(1)}%`, trend };
}

class DashboardController {
    /**
     * Get dashboard statistics
     */
    getStatistics = async (_req: Request, res: Response, next: NextFunction) => {
        try {
            const now = new Date();
            const fstThis = startOfCurrentMonth(now);
            const fstNext = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
            const fstLast = startOfPreviousMonth(now);

            // All tenants vs active (isActive = true)
            const totalTenants = await prisma.tenant.count();
            const activeTenants = await prisma.tenant.count({
                where: { isActive: true }
            });


            // New tenants registered this month vs last
            const tenantsThisMonth = await prisma.tenant.count({
                where: { createdAt: { gte: fstThis, lt: fstNext } }
            });
            const tenantsLastMonth = await prisma.tenant.count({
                where: { createdAt: { gte: fstLast, lt: fstThis } }
            });
            const tenantTrend = formatPctChange(tenantsThisMonth, tenantsLastMonth);

            // New active tenants registered (created) this month vs last — trend on Active Tenants card
            const activeTenantsThisMonth = await prisma.tenant.count({
                where: { isActive: true, createdAt: { gte: fstThis, lt: fstNext } }
            });
            const activeTenantsLastMonth = await prisma.tenant.count({
                where: { isActive: true, createdAt: { gte: fstLast, lt: fstThis } }
            });
            const activeTenantTrend = formatPctChange(activeTenantsThisMonth, activeTenantsLastMonth);

            // Inactive tenants (isActive = false) — headline count + new inactive sign-ups MoM
            const inactiveTenantsCount = await prisma.tenant.count({
                where: { isActive: false }
            });
            const inactiveThisMonth = await prisma.tenant.count({
                where: { isActive: false, createdAt: { gte: fstThis, lt: fstNext } }
            });
            const inactiveLastMonth = await prisma.tenant.count({
                where: { isActive: false, createdAt: { gte: fstLast, lt: fstThis } }
            });
            const inactiveTenantTrend = formatPctChange(inactiveThisMonth, inactiveLastMonth);


            // Get recent tenants (last 5)
            const recentTenants = await prisma.tenant.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: {
                    tenantUsers: {
                        take: 1,
                        orderBy: { createdAt: 'asc' }
                    }
                }
            });

            const revenueByMonth = await this.getRevenueByMonth(now);

            const formattedActivities = await this.buildRecentActivities();

            // Format recent tenants
            const formattedRecentTenants = recentTenants.map(tenant => {
                const owner = tenant.tenantUsers[0];
                const initials = tenant.name
                    .split(' ')
                    .map(word => word[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2);

                return {
                    id: tenant.id,
                    name: tenant.name,
                    email: owner?.email || 'N/A',
                    status: tenant.isActive ? 'active' : 'inactive',
                    initials
                };
            });

            const statistics = {
                totalTenants: {
                    label: 'Total Tenants',
                    value: totalTenants.toString(),
                    change: tenantTrend.change,
                    trend: tenantTrend.trend,
                    color: 'slate',
                    icon: 'building',
                    sublabel: 'new tenants vs last month',
                    tenantDrillFilter: 'all' as const
                },
                activeTenants: {
                    label: 'Active Tenants',
                    value: activeTenants.toString(),
                    change: activeTenantTrend.change,
                    trend: activeTenantTrend.trend,
                    color: 'blue',
                    icon: 'check',
                    sublabel:
                        totalTenants === 0
                            ? 'no tenants yet'
                            : `${activeTenants} of ${totalTenants} with isActive true`,
                    tenantDrillFilter: 'active' as const
                },
                inactiveTenants: {
                    label: 'Inactive Tenants',
                    value: inactiveTenantsCount.toString(),
                    change: inactiveTenantTrend.change,
                    trend: inactiveTenantTrend.trend,
                    color: 'amber',
                    icon: 'x-circle',
                    sublabel: 'isActive false · new inactive sign-ups vs last month',
                    tenantDrillFilter: 'inactive' as const
                }
            };

            const response = {
                statistics: Object.values(statistics),
                recentActivities: formattedActivities,
                recentTenants: formattedRecentTenants,
                revenueByMonth
            };

            sendSuccess(res, response, 'Dashboard statistics retrieved successfully');
        } catch (error) {
            next(error);
        }
    };

    /** Sum of plan price for subscriptions created in each of the last 12 months */
    private async getRevenueByMonth(now: Date): Promise<
        { month: string; value: number; deltaVsPrev: number }[]
    > {
        const start = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);
        const rows = await prisma.$queryRaw<Array<{ m: Date; revenue: unknown }>>`
      SELECT DATE_TRUNC('month', ts."createdAt") AS m,
             COALESCE(SUM(p.price), 0)::float AS revenue
      FROM "tenant_subscriptions" ts
      INNER JOIN "subscription_plans" p ON p.id = ts."planId"
      WHERE ts."createdAt" >= ${start}
      GROUP BY DATE_TRUNC('month', ts."createdAt")
      ORDER BY m ASC
    `;

        const map = new Map<string, number>();
        for (const r of rows) {
            const d = new Date(r.m);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            map.set(key, Number(r.revenue));
        }

        const out: { month: string; value: number; deltaVsPrev: number }[] = [];
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const value = Math.round((map.get(key) ?? 0) * 100) / 100;
            const prevVal = out.length ? out[out.length - 1].value : 0;
            const deltaVsPrev = out.length === 0 ? 0 : value - prevVal;
            out.push({
                month: d.toLocaleString('en', { month: 'short' }),
                value,
                deltaVsPrev
            });
        }
        return out;
    }

    private actorFromLog(log: {
        adminUser?: { name?: string | null; email: string } | null;
        tenantUser?: { name?: string | null; email: string } | null;
    }): string {
        const a = log.adminUser;
        const t = log.tenantUser;
        if (a?.name?.trim()) return a.name.trim();
        if (a?.email) return a.email;
        if (t?.name?.trim()) return t.name.trim();
        if (t?.email) return t.email;
        return 'System';
    }

    private titleFromAuditLog(log: {
        action: string;
        resource: string;
        resourceId?: string | null;
        details: unknown;
    }): string {
        const details = log.details as Record<string, unknown> | null | undefined;
        if (details && typeof details === 'object' && typeof details.summary === 'string') {
            return details.summary as string;
        }
        const id = log.resourceId ? ` ${String(log.resourceId).slice(0, 8)}…` : '';
        return `${log.action} · ${log.resource}${id}`;
    }

    private async buildRecentActivities(): Promise<
        { title: string; time: string; color: string; actorName: string }[]
    > {
        const auditLogs = await prisma.auditLog.findMany({
            take: 20,
            orderBy: { createdAt: 'desc' },
            include: {
                adminUser: { select: { name: true, email: true } },
                tenantUser: { select: { name: true, email: true } },
                tenant: { select: { name: true } }
            }
        });

        const fromAudit = auditLogs.map(log => ({
            title: this.titleFromAuditLog(log),
            time: log.createdAt,
            color: 'blue',
            actorName: this.actorFromLog(log)
        }));

        const recentTenants = await prisma.tenant.findMany({
            take: 8,
            orderBy: { createdAt: 'desc' },
            include: {
                tenantUsers: {
                    take: 1,
                    orderBy: { createdAt: 'asc' },
                    select: { name: true, email: true }
                }
            }
        });

        const fromTenants = recentTenants.map(t => {
            const u = t.tenantUsers[0];
            const actor =
                (u?.name && String(u.name).trim()) ||
                (u?.email && String(u.email).trim()) ||
                'Unknown user';
            return {
                title: `New tenant "${t.name}" registered`,
                time: t.createdAt,
                color: 'green',
                actorName: actor
            };
        });

        const subEvents = await prisma.tenantSubscription.findMany({
            take: 8,
            orderBy: { updatedAt: 'desc' },
            include: { tenant: true, plan: true }
        });

        const fromSubs = subEvents.map((s: any) => ({
            title: `Plan "${s.plan.displayName}" for "${s.tenant.name}" (subscription updated)`,
            time: s.updatedAt,
            color: 'green',
            actorName: 'System'
        }));

        const merged = [...fromAudit, ...fromTenants, ...fromSubs].sort(
            (a, b) => b.time.getTime() - a.time.getTime()
        );
        const seen = new Set<string>();
        const unique: typeof merged = [];
        for (const a of merged) {
            const k = `${a.title}|${a.time.toISOString().slice(0, 13)}`;
            if (seen.has(k)) {
                continue;
            }
            seen.add(k);
            unique.push(a);
            if (unique.length >= 12) {
                break;
            }
        }

        return unique.map(a => ({
            title: a.title,
            time: this.getRelativeTime(a.time),
            color: a.color,
            actorName: a.actorName
        }));
    };

    /**
     * Helper to get relative time string
     */
    private getRelativeTime(date: Date): string {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 60) {
            return diffMins <= 1 ? 'Just now' : `${diffMins} minutes ago`;
        } else if (diffHours < 24) {
            return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
        } else if (diffDays < 7) {
            return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
        } else {
            return date.toLocaleDateString();
        }
    }
}

export default new DashboardController();
