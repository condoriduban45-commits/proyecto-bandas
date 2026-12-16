import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'marching_band_db.json');
const SCHEMA_FILE = path.resolve(__dirname, 'supabase/migrations/001_marching_band_schema.sql');
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'marching-band-api-server',
      configureServer(server) {
        ensureDataDir();
        server.middlewares.use('/api/health', (_req, res) => {
          ensureDataDir();
          const exists = fs.existsSync(DB_FILE);
          const stat = exists ? fs.statSync(DB_FILE) : null;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: true,
              engine: 'PostgreSQL/Supabase Compatible + Persistent Disk Storage',
              dbPath: DB_FILE,
              exists,
              sizeBytes: stat ? stat.size : 0,
              updatedAt: stat ? stat.mtime.toISOString() : null,
            })
          );
        });
        server.middlewares.use('/api/schema', (_req, res) => {
          res.setHeader('Content-Type', 'application/json');
          const sql = fs.existsSync(SCHEMA_FILE)
            ? fs.readFileSync(SCHEMA_FILE, 'utf-8')
            : '-- Esquema no encontrado';
          res.end(JSON.stringify({ ok: true, sql }));
        });
        server.middlewares.use('/api/db', (req, res) => {
          ensureDataDir();
          res.setHeader('Content-Type', 'application/json');
          if (req.method === 'GET') {
            if (!fs.existsSync(DB_FILE)) {
              res.end(JSON.stringify({ initialized: false, data: null }));
              return;
            }
            try {
              const raw = fs.readFileSync(DB_FILE, 'utf-8');
              const parsed = JSON.parse(raw);
              res.end(JSON.stringify({ initialized: true, data: parsed }));
            } catch (err) {
              res.statusCode = 500;
              res.end(JSON.stringify({ initialized: false, error: String(err) }));
            }
            return;
          }
          if (req.method === 'POST') {
            let body = '';
            req.on('data', (chunk) => {
              body += chunk;
            });
            req.on('end', () => {
              try {
                const parsed = JSON.parse(body);
                fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
                const stat = fs.statSync(DB_FILE);
                res.end(
                  JSON.stringify({
                    ok: true,
                    sizeBytes: stat.size,
                    savedAt: stat.mtime.toISOString(),
                  })
                );
              } catch (err) {
                res.statusCode = 400;
                res.end(JSON.stringify({ ok: false, error: String(err) }));
              }
            });
            return;
          }
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
        });
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
