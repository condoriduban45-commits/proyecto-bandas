import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
});

export const registerSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre es obligatorio.').max(120),
  email: z.string().trim().email('Correo electrónico inválido.').max(160),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.').max(100),
  institucion: z.string().trim().max(160).optional().default('Institución Educativa'),
  cargo: z.string().trim().max(100).optional().default('Asistente de Banda'),
  telefono: z.string().trim().max(40).optional().default(''),
});

export const updateProfileSchema = z.object({
  nombre: z.string().trim().min(2).max(120).optional(),
  cargo: z.string().trim().max(100).optional(),
  institucion: z.string().trim().max(160).optional(),
  telefono: z.string().trim().max(40).optional(),
  avatar: z.string().max(2_000_000).optional(),
  biografia: z.string().max(1000).optional(),
  especialidad: z.string().max(120).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Ingresa tu contraseña actual.'),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres.').max(100),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.'),
  code: z.string().trim().min(6, 'El código debe tener 6 dígitos.').max(10),
  newPassword: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres.').max(100),
});
