import { Prisma } from '@prisma/client';

/**
 * Enhanced Prisma error handling with detailed messages
 * Similar to dbErrorCodesValidation but for Prisma errors
 */
export const getPrismaErrorMessage = (error: Prisma.PrismaClientKnownRequestError): string => {
  const code = error.code;
  let columnName: string | null = null;

  // Extract column name from meta if available
  if (error.meta && typeof error.meta === 'object') {
    const target = (error.meta as { target?: string[] })?.target;
    if (target && Array.isArray(target) && target.length > 0) {
      columnName = target[0];
    }
  }

  const columnInfo = columnName ? ` (Column: ${columnName})` : '';

  switch (code) {
    case 'P2002': // Unique constraint violation
      return `A record with this value already exists${columnInfo}`;

    case 'P2003': // Foreign key constraint violation
      return `Cannot perform this operation. Related data exists${columnInfo}`;

    case 'P2025': // Record not found
      return 'Record not found';

    case 'P2014': // Required relation violation
      return `Required relation missing${columnInfo}`;

    case 'P2004': // Constraint violation
      return `Constraint violation${columnInfo}`;

    case 'P2011': // Null constraint violation
      return columnName ? `Missing required field: ${columnName}` : 'A required field is missing';

    case 'P2012': // Value out of range
      return `Value out of range for field${columnInfo}`;

    case 'P2013': // Missing required argument
      return `Missing required argument${columnInfo}`;

    case 'P2015': // Related record not found
      return `Related record not found${columnInfo}`;

    case 'P2016': // Query interpretation error
      return 'Invalid query';

    case 'P2017': // Records for relation not connected
      return `Records for relation not connected${columnInfo}`;

    case 'P2018': // Required connected records not found
      return `Required connected records not found${columnInfo}`;

    case 'P2019': // Input error
      return `Invalid input${columnInfo}`;

    case 'P2020': // Value out of range for type
      return `Value out of range for field type${columnInfo}`;

    case 'P2021': // Table does not exist
      return 'Table not found in the database';

    case 'P2022': // Column does not exist
      return `Column not found${columnInfo}`;

    case 'P2023': // Inconsistent column data
      return `Inconsistent column data${columnInfo}`;

    case 'P2024': // Connection timeout
      return 'Database connection timeout';

    case 'P2026': // Unsupported feature
      return 'Unsupported database feature';

    case 'P2027': // Multiple errors
      return 'Multiple database errors occurred';

    default:
      return `Database error: ${error.message}${columnInfo}`;
  }
};

/**
 * Check if error is a Prisma error and get user-friendly message
 */
export const handlePrismaError = (error: unknown): { message: string; code?: string } => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return {
      message: getPrismaErrorMessage(error),
      code: error.code,
    };
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return {
      message: 'Invalid data provided. Please check your input.',
    };
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return {
      message: 'Database connection failed. Please try again later.',
    };
  }

  if (error instanceof Prisma.PrismaClientRustPanicError) {
    return {
      message: 'Database engine error. Please contact support.',
    };
  }

  return {
    message: error instanceof Error ? error.message : 'An unknown database error occurred',
  };
};
