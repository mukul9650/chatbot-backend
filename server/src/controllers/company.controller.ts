import { Request, Response, NextFunction } from 'express';
import { body, param, query } from 'express-validator';
import companyService from '@/services/company.service';
import * as smtpService from '@/services/smtp.service';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';
import { AdminRequest } from '@/middleware/adminAuth';

const companyFields = [
  body('name').isString().trim().notEmpty().withMessage('Name is required'),
  body('emailId').isEmail().withMessage('Valid email is required'),
  body('infoEmail').isEmail().withMessage('Valid info email is required'),
  body('mobileNo').isString().trim().notEmpty().withMessage('Mobile No is required'),
  body('altMobileNo').optional().isString().trim(),
  body('salesMobileNo').isString().trim().notEmpty().withMessage('Sales Mobile No is required'),
  body('salesEmailId').isEmail().withMessage('Valid sales email is required'),
  body('supportMobileNo').isString().trim().notEmpty().withMessage('Support Mobile No is required'),
  body('supportEmailId').isEmail().withMessage('Valid support email is required'),
  body('accountsEmailId').isEmail().withMessage('Valid accounts email is required'),
  body('pan').isString().trim().notEmpty().withMessage('PAN is required'),
  body('gstin').isString().trim().notEmpty().withMessage('GSTIN is required'),
  body('website').isString().trim().notEmpty().withMessage('Website is required'),
  body('addressLine1').isString().trim().notEmpty().withMessage('Address Line 1 is required'),
  body('addressLine2').isString().trim().notEmpty().withMessage('Address Line 2 is required'),
  body('city').isString().trim().notEmpty().withMessage('City is required'),
  body('state').isString().trim().notEmpty().withMessage('State is required'),
  body('pincode').optional().isString().trim(),
  body('country').optional().isString().trim(),  
  body('smtpHost').optional().isString().trim(),
  body('smtpPort').optional().isInt({ min: 1, max: 65535 }).withMessage('Port must be 1-65535'),
  body('smtpUser').optional().isString().trim(),
  body('smtpPassword').optional().isString(),
  body('smtpFromEmail').optional().isEmail().withMessage('Valid SMTP from email required'),
  body('smtpSecure').optional().isBoolean(),
  body('smtpVerifySsl').optional().isBoolean(),
  body('isActive').optional().isBoolean(),
];

const companyFieldsOptional = companyFields.map((v) => v.optional());

class CompanyController {
  /** GET /companies/single - returns the one org company or null */
  getSingle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const company = await companyService.getSingle();
      sendSuccess(res, company, company ? 'Company retrieved successfully' : 'No company configured');
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const result = await companyService.list(page, limit);
      sendSuccess(res, result, 'Companies retrieved successfully');
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const company = await companyService.getById(req.params.id);
      sendSuccess(res, company, 'Company retrieved successfully');
    } catch (error) {
      next(error);
    }
  };

  create = [
    validate(companyFields),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const company = await companyService.create(req.body);
        sendSuccess(res, company, 'Company created successfully', 201);
      } catch (error) {
        next(error);
      }
    },
  ];

  update = [
    validate([param('id').isUUID().withMessage('Valid company ID is required'), ...companyFieldsOptional]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const company = await companyService.update(req.params.id, req.body);
        sendSuccess(res, company, 'Company updated successfully');
      } catch (error) {
        next(error);
      }
    },
  ];

  delete = [
    validate([param('id').isUUID().withMessage('Valid company ID is required')]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        await companyService.delete(req.params.id);
        sendSuccess(res, null, 'Company deleted successfully');
      } catch (error) {
        next(error);
      }
    },
  ];

  /** POST /companies/:id/smtp/test - Test SMTP and log result */
  testSmtp = [
    validate([
      param('id').isUUID().withMessage('Valid company ID is required'),
      body('recipient').optional().isEmail().withMessage('Recipient must be a valid email'),
    ]),
    async (req: AdminRequest, res: Response, next: NextFunction) => {
      try {
        const companyId = req.params.id;
        const recipient = req.body?.recipient as string | undefined;
        const result = await smtpService.testSmtp({
          companyId,
          recipient,
          testedById: req.adminUser?.id ?? null,
          ipAddress: (req as any).ip || req.socket?.remoteAddress || null,
          userAgent: req.get('user-agent') || null,
        });
        sendSuccess(res, result, result.success ? 'SMTP test succeeded' : 'SMTP test failed');
      } catch (error) {
        next(error);
      }
    },
  ];

  /** GET /companies/:id/smtp/logs - List SMTP test logs */
  getSmtpLogs = [
    validate([
      param('id').isUUID().withMessage('Valid company ID is required'),
      query('page').optional().isInt({ min: 1 }),
      query('limit').optional().isInt({ min: 1, max: 100 }),
    ]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
        const result = await smtpService.getSmtpLogs(req.params.id, page, limit);
        sendSuccess(res, result, 'SMTP test logs retrieved successfully');
      } catch (error) {
        next(error);
      }
    },
  ];
}

export default new CompanyController();
