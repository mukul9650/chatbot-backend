/**
 * Input sanitization utilities for Prisma
 *
 * NOTE: Prisma automatically prevents SQL injection, but we still need:
 * - Type validation and conversion
 * - String sanitization (trim, escape)
 * - Data type normalization
 */

/**
 * Sanitize string input
 */
export const sanitizeString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return String(value).trim();

  return (
    value
      .trim()
      .replace(/\0/g, '') // Remove null bytes
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x1F\x7F]/g, '')
  ); // Remove control characters
};

/**
 * Sanitize number input
 */
export const sanitizeNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;

  const num = Number(value);
  if (isNaN(num)) {
    throw new Error(`Invalid number: ${value}`);
  }

  return num;
};

/**
 * Sanitize integer input
 */
export const sanitizeInteger = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;

  const num = Number(value);
  if (isNaN(num) || !Number.isInteger(num)) {
    throw new Error(`Invalid integer: ${value}`);
  }

  return num;
};

/**
 * Sanitize boolean input
 */
export const sanitizeBoolean = (value: unknown): boolean | null => {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'boolean') return value;

  if (typeof value === 'string') {
    const lower = value.toLowerCase().trim();
    if (lower === 'true' || lower === '1' || lower === 'yes') return true;
    if (lower === 'false' || lower === '0' || lower === 'no') return false;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  throw new Error(`Invalid boolean: ${value}`);
};

/**
 * Sanitize date input
 */
export const sanitizeDate = (value: unknown): Date | null => {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) return value;

  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid date: ${value}`);
    }
    return date;
  }

  throw new Error(`Invalid date type: ${typeof value}`);
};

/**
 * Sanitize email input
 */
export const sanitizeEmail = (value: unknown): string | null => {
  const sanitized = sanitizeString(value);
  if (!sanitized) return null;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(sanitized)) {
    throw new Error(`Invalid email format: ${sanitized}`);
  }

  return sanitized.toLowerCase();
};

/**
 * Sanitize object recursively
 */
export const sanitizeObject = <T extends Record<string, unknown>>(
  obj: T,
  schema?: Partial<Record<keyof T, (value: unknown) => unknown>>
): T => {
  const sanitized = { ...obj };

  for (const key in sanitized) {
    if (schema && schema[key]) {
      try {
        sanitized[key] = schema[key]!(sanitized[key]) as T[typeof key];
      } catch (error) {
        throw new Error(
          `Error sanitizing field "${key}": ${error instanceof Error ? error.message : String(error)}`
        );
      }
    } else if (typeof sanitized[key] === 'string') {
      sanitized[key] = sanitizeString(sanitized[key]) as T[typeof key];
    }
  }

  return sanitized;
};

/**
 * Remove undefined values from object (Prisma doesn't like undefined)
 */
export const removeUndefined = <T extends Record<string, unknown>>(obj: T): Partial<T> => {
  const cleaned: Partial<T> = {};

  for (const key in obj) {
    if (obj[key] !== undefined) {
      cleaned[key] = obj[key];
    }
  }

  return cleaned;
};

/**
 * Sanitize array of objects
 */
export const sanitizeArray = <T>(arr: unknown[], sanitizer: (item: unknown) => T): T[] => {
  if (!Array.isArray(arr)) {
    throw new Error('Expected an array');
  }

  return arr.map((item, index) => {
    try {
      return sanitizer(item);
    } catch (error) {
      throw new Error(
        `Error sanitizing array item at index ${index}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  });
};
