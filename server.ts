import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createEmptyOverrides, sanitizeOverrides } from './src/utils/editorContent.ts';
import type { EditorOverrides } from './src/types/data.ts';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, '.editor-data');
const AUTH_FILE_NAME = 'auth.json';
const CONTENT_FILE_NAME = 'content-overrides.json';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface StoredAuthRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface SessionPayload {
  role: 'editor';
  iat: number;
  exp: number;
}

function resolveDataPath(fileName: string): string {
  const resolved = path.resolve(DATA_DIR, fileName);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return resolved;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getEnvPassword(): string {
  return (process.env.EDITOR_PASSWORD ?? '').trim();
}

function readStoredAuth(): StoredAuthRecord | null {
  const filePath = resolveDataPath(AUTH_FILE_NAME);
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoredAuthRecord>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getAuthStatus(): { configured: boolean; source: 'env' | 'claimed' | 'unclaimed' } {
  if (getEnvPassword().length > 0) {
    return { configured: true, source: 'env' };
  }
  if (readStoredAuth()) {
    return { configured: true, source: 'claimed' };
  }
  return { configured: false, source: 'unclaimed' };
}

function hashPasswordScrypt(password: string, salt?: string): { salt: string; hash: string } {
  const useSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { salt: useSalt, hash: derived };
}

function timingSafeEqualHex(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length === 0 || aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function verifyPassword(candidate: string): boolean {
  const envPass = getEnvPassword();
  if (envPass.length > 0) {
    const a = crypto.createHash('sha256').update(candidate).digest('hex');
    const b = crypto.createHash('sha256').update(envPass).digest('hex');
    return timingSafeEqualHex(a, b);
  }
  const stored = readStoredAuth();
  if (!stored) return false;
  const computed = hashPasswordScrypt(candidate, stored.salt);
  return timingSafeEqualHex(computed.hash, stored.hash);
}

function signSessionToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const payload: SessionPayload = {
    role: 'editor',
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt: payload.exp,
  };
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as Partial<SessionPayload>;
    if (parsed.role !== 'editor' || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

function readContentOverrides(): EditorOverrides {
  const filePath = resolveDataPath(CONTENT_FILE_NAME);
  if (!fs.existsSync(filePath)) return createEmptyOverrides();
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return sanitizeOverrides(JSON.parse(raw));
  } catch {
    return createEmptyOverrides();
  }
}

function writeContentOverrides(overrides: EditorOverrides): EditorOverrides {
  ensureDataDir();
  const sanitized = sanitizeOverrides(overrides);
  sanitized.updatedAt = new Date().toISOString();
  const filePath = resolveDataPath(CONTENT_FILE_NAME);
  fs.writeFileSync(filePath, JSON.stringify(sanitized, null, 2), 'utf-8');
  return sanitized;
}

const attemptStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: Request, res: Response): boolean {
  const ip = req.ip || 'local';
  const now = Date.now();
  const entry = attemptStore.get(ip);
  if (!entry || entry.resetAt <= now) {
    attemptStore.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  entry.count += 1;
  if (entry.count > 20) {
    res.status(429).json({ error: '試行回数が上限を超えました。しばらくしてからお試しください。' });
    return false;
  }
  return true;
}

function requireEditorAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '認証トークンが必要です。' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'セッションが無効または期限切れです。再ログインしてください。' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/content', (_req, res) => {
    res.json({ overrides: readContentOverrides() });
  });

  app.get('/api/editor/status', (_req, res) => {
    res.json(getAuthStatus());
  });

  app.post('/api/editor/setup', (req, res) => {
    if (!checkRateLimit(req, res)) return;

    const status = getAuthStatus();
    if (status.configured) {
      res.status(409).json({ error: '編集パスワードはすでに設定されています。' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'パスワードは6文字以上128文字以内で入力してください。' });
      return;
    }

    try {
      ensureDataDir();
      const { salt, hash } = hashPasswordScrypt(password);
      const record: StoredAuthRecord = {
        salt,
        hash,
        createdAt: new Date().toISOString(),
      };
      const authPath = resolveDataPath(AUTH_FILE_NAME);
      fs.writeFileSync(authPath, JSON.stringify(record, null, 2), { flag: 'wx', mode: 0o600 });
      const session = signSessionToken();
      res.status(201).json({ ...session, source: 'claimed' });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EEXIST') {
        res.status(409).json({ error: '編集パスワードはすでに設定されています。' });
        return;
      }
      res.status(500).json({ error: 'パスワードの保存に失敗しました。' });
    }
  });

  app.post('/api/editor/login', (req, res) => {
    if (!checkRateLimit(req, res)) return;

    const status = getAuthStatus();
    if (!status.configured) {
      res.status(409).json({ error: '初回パスワードの設定が必要です。', needsSetup: true });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || !verifyPassword(password)) {
      res.status(401).json({ error: 'パスワードが正しくありません。' });
      return;
    }

    const session = signSessionToken();
    res.json({ ...session, source: status.source });
  });

  app.get('/api/editor/verify', requireEditorAuth, (_req, res) => {
    res.json({ authenticated: true });
  });

  app.put('/api/editor/content', requireEditorAuth, (req, res) => {
    const payload = req.body?.overrides ?? req.body;
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ error: '無効なコンテンツデータです。' });
      return;
    }
    const saved = writeContentOverrides(payload as EditorOverrides);
    res.json({ overrides: saved });
  });

  app.post('/api/editor/reset', requireEditorAuth, (_req, res) => {
    const filePath = resolveDataPath(CONTENT_FILE_NAME);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.json({ overrides: createEmptyOverrides() });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
