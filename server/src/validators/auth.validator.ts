import { z } from 'zod';
import {
  ValidationResult,
  validateCargo,
  validateDescriptiveText,
  validateEmail,
  validateFullName,
  validateNickname,
} from '../utils/validationRules.js';

function zodValidatedString(validator: (v: string) => ValidationResult) {
  return z
    .string()
    .transform((val, ctx) => {
      const res = validator(val);
      if (!res.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: res.error || 'Valor inválido.',
        });
        return z.NEVER;
      }
      return res.normalized;
    });
}

export const loginSchema = z.object({
  email: zodValidatedString(validateEmail),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

export const registerSchema = z.object({
  nombre: zodValidatedString(validateFullName),
  nickname: zodValidatedString(validateNickname),
  email: zodValidatedString(validateEmail),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.').max(100),
  institucion: z
    .string()
    .optional()
    .default('Institución Educativa')
    .transform((val, ctx) => {
      const res = validateDescriptiveText(val || 'Institución Educativa', 'Institución educativa', 3, 160);
      if (!res.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Institución inválida.' });
        return z.NEVER;
      }
      return res.normalized;
    }),
  cargo: z
    .string()
    .optional()
    .default('Asistente de Dirección')
    .transform((val, ctx) => {
      const res = validateCargo(val || 'Asistente de Dirección');
      if (!res.valid) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: res.error || 'Cargo inválido.' });
        return z.NEVER;
      }
      return res.normalized;
    }),
  telefono: z.string().trim().max(40).optional().default(''),
  rol: z
    .string()
    .optional()
    .superRefine((val, ctx) => {
      if (val && val !== 'Asistente') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'El registro público solo permite cuentas con rol Asistente.',
        });
      }
    }),
});

export const updateProfileSchema = z
  .object({
    nombre: zodValidatedString(validateFullName).optional(),
    nickname: zodValidatedString(validateNickname).optional(),
    cargo: zodValidatedString(validateCargo).optional(),
    institucion: zodValidatedString((v) =>
      validateDescriptiveText(v, 'Institución educativa', 3, 160)
    ).optional(),
    telefono: z.string().trim().max(40).optional(),
    avatar: z.string().max(2_000_000).optional(),
    biografia: z.string().max(1000).optional(),
    especialidad: z.string().max(120).optional(),
  })
  .superRefine((_data, _ctx) => {
    // Unknown privilege fields (rol, rolId, activo) are ignored by Zod strip; controller also guards
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Ingresa tu contraseña actual.'),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres.').max(100),
});

export const forgotPasswordSchema = z.object({
  email: zodValidatedString(validateEmail),
});

export const resetPasswordSchema = z.object({
  email: zodValidatedString(validateEmail),
  code: z.string().trim().min(6, 'El código debe tener 6 dígitos.').max(10),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres.').max(100),
});
