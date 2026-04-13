import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import env from '@/config/env';
import { UnauthorizedError } from '@/utils/errors';
import { sendError } from '@/utils/response';
import { StatusCodes } from 'http-status-codes';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    tenantId?: string;
    roleIds?: string[];
    role?: string;
    isAdmin: boolean;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('No token provided');
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, env.JWT_SECRET) as {
      id: string;
      email: string;
      tenantId?: string;
      roleIds?: string[];
      role?: string;
      isAdmin: boolean;
    };

    req.user = {
      id: decoded.id,
      email: decoded.email,
      tenantId: decoded.tenantId,
      roleIds: decoded.roleIds || [],
      role: decoded.role,
      isAdmin: !!decoded.isAdmin,
    };

    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      sendError(res, error.message, error.statusCode);
      return;
    }
    sendError(res, 'Invalid or expired token', StatusCodes.UNAUTHORIZED);
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Authentication required', StatusCodes.UNAUTHORIZED);
      return;
    }

    if (roles.length > 0 && (!req.user.role || !roles.includes(req.user.role))) {
      sendError(res, 'Insufficient permissions', StatusCodes.FORBIDDEN);
      return;
    }

    next();
  };
};
