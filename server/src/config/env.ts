import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carga .env desde server/.env y/o raíz MARCHCORE/.env si existen
const envCandidates = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env'),
];

for (const candidate of envCandidates) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate, override: false });
  }
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().optional().default(''),
  DIRECT_URL: z.string().optional().default(''),
  CORS_ORIGIN: z
    .string()
    .default(
      'http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001'
    ),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET debe tener al menos 16 caracteres')
    .default('marchcore-dev-secret-change-in-production-2026'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(15),
});

type ParsedEnv = z.infer<typeof envSchema>;
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Error en variables de entorno:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data: ParsedEnv = parsed.data;
const serverRoot = path.resolve(__dirname, '../..');
const uploadAbsoluteDir = path.isAbsolute(data.UPLOAD_DIR)
  ? data.UPLOAD_DIR
  : path.resolve(serverRoot, data.UPLOAD_DIR);

export const env: ParsedEnv & {
  serverRoot: string;
  uploadAbsoluteDir: string;
  hasDatabaseUrl: boolean;
} = {
  ...data,
  CORS_ORIGIN: data.CORS_ORIGIN ?? 'http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001',
  MAX_FILE_SIZE_MB: data.MAX_FILE_SIZE_MB ?? 15,
  serverRoot,
  uploadAbsoluteDir,
  hasDatabaseUrl: Boolean(data.DATABASE_URL && !data.DATABASE_URL.includes('USUARIO:PASSWORD')),
};
