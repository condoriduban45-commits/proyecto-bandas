import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

interface ValidationTargets {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(targets: ValidationTargets) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (targets.params) {
        req.params = targets.params.parse(req.params);
      }
      if (targets.query) {
        req.query = targets.query.parse(req.query);
      }
      if (targets.body) {
        req.body = targets.body.parse(req.body);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
