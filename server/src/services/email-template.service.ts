import prisma from '@/config/database';
import { NotFoundError } from '@/utils/errors';

const db = prisma as any;

export interface EmailTemplateVariables {
  [key: string]: string;
}

/**
 * Replace {{variableName}} in text with values from variables map.
 * Only replaces keys that exist in variableNames allowlist when provided.
 */
export function replaceTemplateVariables(
  text: string,
  variables: EmailTemplateVariables,
  allowedKeys?: string[] | null
): string {
  if (!text) return text;
  const keys = allowedKeys && Array.isArray(allowedKeys) ? allowedKeys : Object.keys(variables);
  let out = text;
  for (const key of keys) {
    const value = variables[key];
    if (value !== undefined && value !== null) {
      const re = new RegExp(`\\{\\{${escapeRegExp(key)}\\}\\}`, 'g');
      out = out.replace(re, String(value));
    }
  }
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getTemplateByKey(key: string) {
  const template = await db.emailTemplate?.findUnique({
    where: { key, isActive: true },
  });
  if (!template) throw new NotFoundError(`Email template not found: ${key}`);
  return template;
}

export async function listTemplates(page: number = 1, limit: number = 50) {
  if (!db.emailTemplate) return { items: [], total: 0, page, limit };
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    db.emailTemplate.findMany({
      where: {},
      orderBy: { key: 'asc' },
      skip,
      take: limit,
    }),
    db.emailTemplate.count(),
  ]);
  return { items, total, page, limit };
}

export async function createTemplate(data: {
  key: string;
  name: string;
  description?: string | null;
  subject: string;
  bodyHtml: string;
  bodyText?: string | null;
  variableNames?: string[] | null;
  isActive?: boolean;
}) {
  if (!db.emailTemplate) throw new Error('Email templates not available');
  return db.emailTemplate.create({
    data: {
      ...data,
      isActive: data.isActive ?? true,
    },
  });
}

export async function updateTemplate(
  id: string,
  data: Partial<{
    name: string;
    description: string | null;
    subject: string;
    bodyHtml: string;
    bodyText: string | null;
    variableNames: string[] | null;
    isActive: boolean;
  }>
) {
  if (!db.emailTemplate) throw new Error('Email templates not available');
  return db.emailTemplate.update({
    where: { id },
    data,
  });
}
