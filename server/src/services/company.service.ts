import prisma from '@/config/database';
import { NotFoundError } from '@/utils/errors';
import { encryptSmtpPassword } from '@/utils/encryption';

const db = prisma as any;

/** Company payload for create/update (smtpPassword is plain; stored as smtpPasswordEnc) */
export interface CompanyCreateInput {
  name: string;
  emailId: string;
  infoEmail: string;
  mobileNo: string;
  altMobileNo?: string | null;
  salesMobileNo: string;
  salesEmailId: string;
  supportMobileNo: string;
  supportEmailId: string;
  accountsEmailId: string;
  pan: string;
  gstin: string;
  website: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode?: string | null;
  country?: string | null;  
  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpPassword?: string | null;
  smtpFromEmail?: string | null;
  smtpSecure?: boolean;
  smtpVerifySsl?: boolean;
  isActive?: boolean;
}

export type CompanyUpdateInput = Partial<CompanyCreateInput>;

/** Strip smtpPasswordEnc from API responses */
function toPublicCompany(company: any) {
  if (!company) return company;
  const { smtpPasswordEnc, ...rest } = company;
  return rest;
}

class CompanyService {
  /** Get the single org company (first by updatedAt). Returns null if none. */
  async getSingle() {
    const company = await db.company.findFirst({
      where: {},
      orderBy: { updatedAt: 'desc' },
      include: {
        smtpTestLogs: {
          orderBy: { testedAt: 'desc' },
          take: 50,
          include: {
            testedBy: { select: { id: true, email: true, name: true } },
          },
        },
      },
    });
    return company ? toPublicCompany(company) : null;
  }

  async list(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      db.company.findMany({
        where: {},
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          emailId: true,
          infoEmail: true,
          mobileNo: true,
          altMobileNo: true,
          salesMobileNo: true,
          salesEmailId: true,
          supportMobileNo: true,
          supportEmailId: true,
          accountsEmailId: true,
          pan: true,
          gstin: true,
          website: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          pincode: true,
          country: true,          
          smtpHost: true,
          smtpPort: true,
          smtpUser: true,
          smtpFromEmail: true,
          smtpSecure: true,
          smtpVerifySsl: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      db.company.count(),
    ]);
    return { items, total, page, limit };
  }

  async getById(id: string) {
    const company = await db.company.findUnique({
      where: { id },
      include: {
        smtpTestLogs: {
          orderBy: { testedAt: 'desc' },
          take: 50,
          include: {
            testedBy: { select: { id: true, email: true, name: true } },
          },
        },
      },
    });
    if (!company) throw new NotFoundError('Company not found');
    return toPublicCompany(company);
  }

  async create(data: CompanyCreateInput) {
    const smtpPasswordEnc = data.smtpPassword
      ? encryptSmtpPassword(data.smtpPassword)
      : null;
    const { smtpPassword: _, ...rest } = data;
    const company = await db.company.create({
      data: {
        ...rest,
        smtpPasswordEnc,
        smtpPort: rest.smtpPort != null ? Number(rest.smtpPort) : undefined,
      },
    });
    return toPublicCompany(company);
  }

  async update(id: string, data: CompanyUpdateInput) {
    const existing = await db.company.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Company not found');

    const smtpPasswordEnc =
      data.smtpPassword !== undefined
        ? data.smtpPassword
          ? encryptSmtpPassword(data.smtpPassword)
          : null
        : undefined;
    const { smtpPassword: _, ...rest } = data;
    const updateData: any = { ...rest };
    if (smtpPasswordEnc !== undefined) updateData.smtpPasswordEnc = smtpPasswordEnc;
    if (rest.smtpPort !== undefined) updateData.smtpPort = rest.smtpPort != null ? Number(rest.smtpPort) : null;
    const company = await db.company.update({
      where: { id },
      data: updateData,
    });
    return toPublicCompany(company);
  }

  async delete(id: string) {
    const existing = await db.company.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Company not found');
    await db.company.delete({ where: { id } });
  }
}

export default new CompanyService();
