import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import authService from '@/services/auth.service';
import { sendSuccess } from '@/utils/response';
import { validate } from '@/middleware/validator';

class AuthController {
  register = [
    validate([
      body('email').isEmail().withMessage('Please provide a valid email'),
      body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage(
          'Password must contain at least one uppercase letter, one lowercase letter, and one number'
        ),
      body('name').optional().isString().trim(),
      body('tenantName')
        .notEmpty()
        .withMessage('Organization name is required')
        .isString()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Organization name must be between 2 and 100 characters'),
      body('tenantSlug')
        .optional()
        .isString()
        .trim()
        .matches(/^[a-z0-9-]+$/)
        .withMessage('Organization slug can only contain lowercase letters, numbers, and hyphens'),
    ]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.register(req.body);
        sendSuccess(res, result, 'User and organization registered successfully', 201);
      } catch (error) {
        next(error);
      }
    },
  ];

  login = [
    validate([
      body('email').isEmail().withMessage('Please provide a valid email'),
      body('password').notEmpty().withMessage('Password is required'),
      body('tenantSlug').optional().isString().trim(),
    ]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.login(req.body);
        sendSuccess(res, result, 'Login successful');
      } catch (error) {
        next(error);
      }
    },
  ];

  refreshToken = [
    validate([body('refreshToken').notEmpty().withMessage('Refresh token is required')]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { refreshToken } = req.body;
        const tokens = await authService.refreshToken(refreshToken);
        sendSuccess(res, tokens, 'Token refreshed successfully');
      } catch (error) {
        next(error);
      }
    },
  ];

  forgotPassword = [
    validate([
      body('email').isEmail().withMessage('Valid email is required'),
      body('tenantSlug').optional().isString().trim(),
    ]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.requestPasswordReset(req.body);
        sendSuccess(res, result, result.message);
      } catch (error) {
        next(error);
      }
    },
  ];

  resetPassword = [
    validate([
      body('token').notEmpty().withMessage('Reset token is required'),
      body('newPassword')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain uppercase, lowercase, and number'),
    ]),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await authService.resetPassword(req.body);
        sendSuccess(res, result, result.message);
      } catch (error) {
        next(error);
      }
    },
  ];
}

export default new AuthController();
