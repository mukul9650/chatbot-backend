/**
 * Plan Snapshot Utility (CRM backend copy)
 *
 * Captures a frozen copy of a Plan's limits/features at subscription time.
 */

import type { Plan } from '@prisma/client';

export interface PlanSnapshot {
  name: string;
  displayName: string;
  maxUsers: number;
  maxStorage: number;
  maxApiCallsPerMonth: number;
  maxConversationsPerMonth: number;
  maxMessagesPerConversation: number;
  maxDocuments: number;
  allowedAiModels: unknown;
  analyticsLevel: string;
  apiAccess: boolean;
  compliance: boolean;
  customBranding: string;
  customDomain: boolean;
  customIntegrations: boolean;
  sla: boolean;
  sso: boolean;
  webhooks: boolean;
  features: unknown;
  isActive: boolean;
}

export function snapshotPlan(plan: Plan): PlanSnapshot {
  return {
    name: plan.name,
    displayName: plan.displayName,
    maxUsers: plan.maxUsers,
    maxStorage: plan.maxStorage,
    maxApiCallsPerMonth: plan.maxApiCallsPerMonth,
    maxConversationsPerMonth: plan.maxConversationsPerMonth,
    maxMessagesPerConversation: plan.maxMessagesPerConversation,
    maxDocuments: plan.maxDocuments,
    allowedAiModels: plan.allowedAiModels,
    analyticsLevel: plan.analyticsLevel,
    apiAccess: plan.apiAccess,
    compliance: plan.compliance,
    customBranding: plan.customBranding,
    customDomain: plan.customDomain,
    customIntegrations: plan.customIntegrations,
    sla: plan.sla,
    sso: plan.sso,
    webhooks: plan.webhooks,
    features: plan.features,
    isActive: plan.isActive,
  };
}

export function getEffectivePlan(subscription: { planSnapshot?: unknown; plan?: unknown }): PlanSnapshot {
  if (subscription.planSnapshot && typeof subscription.planSnapshot === 'object') {
    return subscription.planSnapshot as PlanSnapshot;
  }
  if (subscription.plan) {
    return snapshotPlan(subscription.plan as Plan);
  }
  throw new Error('No plan snapshot or plan relation available on subscription');
}
