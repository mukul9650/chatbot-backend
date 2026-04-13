import { Request, Response, NextFunction } from 'express';
import { ValidationChain, body } from 'express-validator';
import { validate } from './validator';

/**
 * Dynamic validation middleware
 * Selects validation rules based on form_name or other request parameters
 *
 * Usage:
 * router.post('/endpoint', dynamicValidator('form_name'), controller.handler);
 */

export interface ValidationMap {
  [key: string]: ValidationChain[];
}

/**
 * Create dynamic validator middleware
 */
export const createDynamicValidator = (
  getFormName: (req: Request) => string | undefined,
  validationMap: ValidationMap,
  defaultValidations?: ValidationChain[]
) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const formName = getFormName(req);

    if (!formName) {
      return res.status(400).json({
        success: false,
        error: 'form_name is required',
        timestamp: new Date().toISOString(),
      });
    }

    const selectedValidations = validationMap[formName];

    if (!selectedValidations) {
      return res.status(400).json({
        success: false,
        error: `Invalid form_name: ${formName}`,
        timestamp: new Date().toISOString(),
      });
    }

    // Combine default validations with selected validations
    const allValidations = [...(defaultValidations || []), ...selectedValidations];

    // Use existing validate middleware
    return validate(allValidations)(req, res, next);
  };
};

/**
 * Common base validations
 */
export const baseValidations: ValidationChain[] = [
  body('data').notEmpty().withMessage('Data is required'),
  body('data.form_name').notEmpty().withMessage('form_name is required'),
];

/**
 * Dynamic validator for form_name pattern
 * Extracts form_name from req.body.data.form_name
 */
export const dynamicFormValidator = (validationMap: ValidationMap) => {
  return createDynamicValidator(req => req.body?.data?.form_name, validationMap, baseValidations);
};

/**
 * Example usage:
 *
 * const validationMap = {
 *   'users': [
 *     body('data.email').isEmail(),
 *     body('data.name').notEmpty(),
 *   ],
 *   'products': [
 *     body('data.name').notEmpty(),
 *     body('data.price').isFloat({ min: 0 }),
 *   ],
 * };
 *
 * router.post('/api/data', dynamicFormValidator(validationMap), controller.handler);
 */
