import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { recordActivity } from '../utils/audit.js';
import { badRequest, conflict, forbidden, notFound, unauthorized } from '../utils/errors.js';
import { RoleName, signAccessToken } from '../utils/jwt.js';
import { mapSafeUser } from '../utils/mappers.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const recoveryTokenStore = new Map<string, { codeHash: string; expiresAt: number }>();

export async function loginUser(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
    include: { rol: true },
  });

  if (!user) {
    throw unauthorized('Correo electrónico o contraseña incorrectos.');
  }
  if (!user.activo) {
    throw forbidden('Esta cuenta está desactivada. Contacta al Administrador.');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw unauthorized('Correo electrónico o contraseña incorrectos.');
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { ultimoAcceso: new Date() },
    include: { rol: true },
  });

  await recordActivity({
    usuarioId: updated.id,
    usuarioNombre: updated.nombre,
    modulo: 'Autenticación',
    accion: `Inicio de sesión exitoso (${updated.rol.codigo})`,
    tipo: 'info',
  });

  const token = signAccessToken({
    sub: updated.id,
    email: updated.email,
    rol: updated.rol.codigo as RoleName,
  });

  return {
    token,
    user: mapSafeUser(updated),
    permissions: updated.rol.permisos,
  };
}

export async function registerPublicUser(input: {
  nombre: string;
  nickname: string;
  email: string;
  password: string;
  institucion: string;
  cargo: string;
  telefono: string;
  rol?: string;
}) {
  if (input.rol && input.rol !== 'Asistente') {
    throw forbidden('El registro público no permite seleccionar un rol privilegiado.');
  }
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanNickname = input.nickname.trim().toLowerCase();
  const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (existingEmail) {
    throw conflict('Ya existe una cuenta registrada con este correo electrónico.');
  }
  const existingNick = await prisma.user.findUnique({ where: { nickname: cleanNickname } });
  if (existingNick) {
    throw conflict('Este nickname ya está en uso. Elige otro.');
  }

  // Seguridad: el registro público crea cuentas con rol Asistente por defecto.
  // Un Administrador puede promover roles desde la administración de usuarios.
  const assistantRole = await prisma.role.findUnique({ where: { codigo: 'Asistente' } });
  if (!assistantRole) {
    throw notFound('No se encontró el rol base Asistente en la base de datos.');
  }

  const initials = input.nombre
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const passwordHash = await hashPassword(input.password);

  const created = await prisma.user.create({
    data: {
      rolId: assistantRole.id,
      nombre: input.nombre.trim(),
      nickname: cleanNickname,
      email: cleanEmail,
      passwordHash,
      cargo: input.cargo || 'Asistente de Dirección',
      institucion: input.institucion || 'Institución Educativa',
      telefono: input.telefono || '',
      avatarUrl: initials || 'MB',
      biografia: 'Cuenta registrada en MARCHCORE.',
      activo: true,
      ultimoAcceso: new Date(),
    },
    include: { rol: true },
  });

  await recordActivity({
    usuarioId: created.id,
    usuarioNombre: created.nombre,
    modulo: 'Cuentas',
    accion: `Nueva cuenta registrada: ${created.nombre} (${created.rol.codigo})`,
    tipo: 'exito',
  });

  const token = signAccessToken({
    sub: created.id,
    email: created.email,
    rol: created.rol.codigo as RoleName,
  });

  return {
    token,
    user: mapSafeUser(created),
    permissions: created.rol.permisos,
  };
}

export async function getCurrentUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { rol: true },
  });
  if (!user) throw notFound('Usuario no encontrado.');
  return {
    user: mapSafeUser(user),
    permissions: user.rol.permisos,
  };
}

export async function updateOwnProfile(
  userId: string,
  patch: {
    nombre?: string;
    nickname?: string;
    cargo?: string;
    institucion?: string;
    telefono?: string;
    avatar?: string;
    biografia?: string;
    especialidad?: string;
  }
) {
  let cleanNickname: string | undefined;
  if (patch.nickname !== undefined) {
    cleanNickname = patch.nickname.trim().toLowerCase();
    const taken = await prisma.user.findFirst({
      where: { nickname: cleanNickname, NOT: { id: userId } },
    });
    if (taken) {
      throw conflict('Este nickname ya está en uso por otro usuario.');
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(patch.nombre !== undefined ? { nombre: patch.nombre } : {}),
      ...(cleanNickname !== undefined ? { nickname: cleanNickname } : {}),
      ...(patch.cargo !== undefined ? { cargo: patch.cargo } : {}),
      ...(patch.institucion !== undefined ? { institucion: patch.institucion } : {}),
      ...(patch.telefono !== undefined ? { telefono: patch.telefono } : {}),
      ...(patch.avatar !== undefined ? { avatarUrl: patch.avatar } : {}),
      ...(patch.biografia !== undefined ? { biografia: patch.biografia } : {}),
      ...(patch.especialidad !== undefined ? { especialidad: patch.especialidad } : {}),
    },
    include: { rol: true },
  });

  await recordActivity({
    usuarioId: updated.id,
    usuarioNombre: updated.nombre,
    modulo: 'Perfil',
    accion: `Actualizó datos del perfil de usuario (${updated.nombre})`,
    tipo: 'exito',
  });

  return mapSafeUser(updated);
}

export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('Usuario no encontrado.');

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw badRequest('La contraseña actual ingresada no es correcta.');
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  await recordActivity({
    usuarioId: user.id,
    usuarioNombre: user.nombre,
    modulo: 'Seguridad',
    accion: 'Actualizó su contraseña de acceso',
    tipo: 'exito',
  });
}

export async function requestPasswordRecovery(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) {
    throw notFound('No encontramos ninguna cuenta asociada a este correo.');
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  recoveryTokenStore.set(cleanEmail, {
    codeHash,
    expiresAt: Date.now() + 15 * 60 * 1000,
  });

  await recordActivity({
    usuarioId: user.id,
    usuarioNombre: user.nombre,
    modulo: 'Seguridad',
    accion: `Solicitó código de recuperación de contraseña para ${cleanEmail}`,
    tipo: 'info',
  });

  return {
    message: 'Código de recuperación generado.',
    ...(env.NODE_ENV === 'development' ? { code } : {}),
  };
}

export async function resetPasswordWithRecoveryCode(
  email: string,
  code: string,
  newPassword: string
) {
  const cleanEmail = email.trim().toLowerCase();
  const entry = recoveryTokenStore.get(cleanEmail);
  const codeHash = crypto.createHash('sha256').update(code.trim()).digest('hex');

  if (!entry || entry.expiresAt < Date.now() || entry.codeHash !== codeHash) {
    throw badRequest('El código de verificación es inválido o ha expirado.');
  }

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) throw notFound('Cuenta no encontrada.');

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  recoveryTokenStore.delete(cleanEmail);

  await recordActivity({
    usuarioId: user.id,
    usuarioNombre: user.nombre,
    modulo: 'Seguridad',
    accion: `Contraseña restablecida para ${cleanEmail}`,
    tipo: 'exito',
  });
}
