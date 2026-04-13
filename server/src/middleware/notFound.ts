import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { sendError } from '@/utils/response';

export const notFoundHandler = (req: Request, res: Response, _next: NextFunction): Response => {
  return sendError(res, `Route ${req.originalUrl} not found`, StatusCodes.NOT_FOUND);
};
