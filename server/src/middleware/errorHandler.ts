import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AppError } from '@/utils/errors';
import { sendError } from '@/utils/response';
import { logger } from '@/utils/logger';
import { Prisma } from '@prisma/client';
import { handlePrismaError } from '@/utils/prismaErrors';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  // Log error
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  // Handle known AppError
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode);
  }

  // Handle Prisma errors with enhanced messages
  if (
    err instanceof Prisma.PrismaClientKnownRequestError ||
    err instanceof Prisma.PrismaClientValidationError ||
    err instanceof Prisma.PrismaClientInitializationError ||
    err instanceof Prisma.PrismaClientRustPanicError
  ) {
    const { message, code } = handlePrismaError(err);

    // Map Prisma error codes to HTTP status codes
    let statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
    if (code === 'P2002') statusCode = StatusCodes.CONFLICT;
    else if (code === 'P2025' || code === 'P2015') statusCode = StatusCodes.NOT_FOUND;
    else if (code === 'P2011' || code === 'P2013') statusCode = StatusCodes.BAD_REQUEST;
    else if (code === 'P2003' || code === 'P2014') statusCode = StatusCodes.CONFLICT;
    else if (code === 'P2024') statusCode = StatusCodes.REQUEST_TIMEOUT;

    return sendError(res, message, statusCode);
  }

  // Handle validation errors from express-validator
  if (err.name === 'ValidationError') {
    return sendError(res, err.message, StatusCodes.BAD_REQUEST);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 'Invalid token', StatusCodes.UNAUTHORIZED);
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 'Token expired', StatusCodes.UNAUTHORIZED);
  }

  // Default to 500 server error
  const message = process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message;

  return sendError(res, message, StatusCodes.INTERNAL_SERVER_ERROR);
};
