import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

import { parseTransactionLocally } from './src/services/localParser';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const isProduction =
  process.env.NODE_ENV === 'production' ||
  !process.argv[1]?.endsWith('server.ts');

app.use(express.json({ limit: '1mb' }));

// Session & OTP signing keys (env or ephemeral in-memory randomBytes fallback)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const OTP_SECRET = crypto.randomBytes(32).toString('hex');

interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordSalt?: string;
  passwordHash?: string;
  createdAt: number;
}

interface OtpRecord {
  otpHash: string;
  expiresAt: number;
  attemptsLeft: number;
  lastSentAt: number;
  requestCount: number;
  windowStartAt: number;
}

interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: SessionPayload;
}

// In-memory stores for users and short-lived OTP challenges
const userStore = new Map<string, UserRecord>();
const otpStore = new Map<string, OtpRecord>();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const OTP_COOLDOWN_MS = 30 * 1000; // 30 seconds
const OTP_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const OTP_MAX_REQUESTS_PER_WINDOW = 8;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest('hex');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

function signSessionToken(user: UserRecord): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    return;
  }
  req.user = payload;
  next();
}

function getOrCreateUser(email: string, name?: string): UserRecord {
  const existing = userStore.get(email);
  if (existing) return existing;

  const fallbackName = email.split('@')[0] || 'User';
  const cleanName =
    typeof name === 'string' && name.trim().length > 0
      ? name.trim().slice(0, 80)
      : fallbackName;

  const user: UserRecord = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    email,
    name: cleanName,
    createdAt: Date.now(),
  };
  userStore.set(email, user);
  return user;
}

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'KASO' });
});

// Auth Route: Request 6-digit Email OTP
app.post('/api/auth/request-otp', async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const now = Date.now();
    const existingOtp = otpStore.get(email);

    if (existingOtp) {
      if (now - existingOtp.lastSentAt < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - existingOtp.lastSentAt)) / 1000);
        res.status(429).json({
          error: `Please wait ${waitSec} seconds before requesting another OTP.`,
          retryAfterSeconds: waitSec,
        });
        return;
      }

      if (
        now - existingOtp.windowStartAt < OTP_RATE_WINDOW_MS &&
        existingOtp.requestCount >= OTP_MAX_REQUESTS_PER_WINDOW
      ) {
        res.status(429).json({
          error: 'Too many OTP requests for this email. Please try again later.',
        });
        return;
      }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(email, otp);

    const windowReset = !existingOtp || now - existingOtp.windowStartAt >= OTP_RATE_WINDOW_MS;
    otpStore.set(email, {
      otpHash,
      expiresAt: now + OTP_TTL_MS,
      attemptsLeft: 5,
      lastSentAt: now,
      requestCount: windowReset ? 1 : existingOtp.requestCount + 1,
      windowStartAt: windowReset ? now : existingOtp.windowStartAt,
    });

    const resendKey = process.env.RESEND_API_KEY;
    const hasEmailProvider =
      resendKey && resendKey.trim().length > 10 && !resendKey.startsWith('MY_');

    if (hasEmailProvider) {
      const fromAddress = process.env.EMAIL_FROM || 'KASO <onboarding@resend.dev>';
      const emailResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [email],
          subject: 'Your KASO Sign-In OTP Code',
          text: `Your KASO verification code is ${otp}. It expires in 5 minutes. If you did not request this code, you can ignore this email.`,
        }),
      });

      if (!emailResp.ok) {
        const errText = await emailResp.text();
        console.error('Failed to send OTP email via Resend:', errText);
        res.status(502).json({ error: 'Unable to send OTP email. Please check email settings.' });
        return;
      }

      res.json({
        success: true,
        delivery: 'email',
        expiresInSeconds: OTP_TTL_MS / 1000,
      });
      return;
    }

    // Preview mode when no external email provider is configured
    console.log(`[KASO Auth Preview] OTP for ${email}: ${otp}`);
    res.json({
      success: true,
      delivery: 'preview',
      previewOtp: otp,
      expiresInSeconds: OTP_TTL_MS / 1000,
    });
  } catch (err) {
    console.error('Error in /api/auth/request-otp:', err);
    res.status(500).json({ error: 'Failed to generate OTP. Please try again.' });
  }
});

// Auth Route: Verify 6-digit Email OTP
app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const rawOtp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';

  if (!email) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }

  if (!/^\d{6}$/.test(rawOtp)) {
    res.status(400).json({ error: 'Please enter the 6-digit OTP code.' });
    return;
  }

  const record = otpStore.get(email);
  if (!record) {
    res.status(400).json({ error: 'No active OTP found for this email. Please request a new code.' });
    return;
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    res.status(400).json({ error: 'This OTP has expired. Please request a new code.' });
    return;
  }

  const incomingHash = hashOtp(email, rawOtp);
  if (!safeEqualHex(incomingHash, record.otpHash)) {
    record.attemptsLeft -= 1;
    if (record.attemptsLeft <= 0) {
      otpStore.delete(email);
      res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
      return;
    }
    res.status(401).json({
      error: `Invalid OTP code. ${record.attemptsLeft} attempt${record.attemptsLeft === 1 ? '' : 's'} remaining.`,
    });
    return;
  }

  otpStore.delete(email);
  const user = getOrCreateUser(email);
  const token = signSessionToken(user);

  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
});

// Auth Route: Register with Email + Password
app.post('/api/auth/register', (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

  if (!email) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const existing = userStore.get(email);
  if (existing && existing.passwordHash) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);

  const user = getOrCreateUser(email, name);
  if (name) {
    user.name = name.slice(0, 80);
  }
  user.passwordSalt = salt;
  user.passwordHash = passwordHash;
  userStore.set(email, user);

  const token = signSessionToken(user);
  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
});

// Auth Route: Sign in with Email + Password
app.post('/api/auth/login', (req: Request, res: Response) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = userStore.get(email);
  if (!user || !user.passwordHash || !user.passwordSalt) {
    res.status(401).json({
      error: 'Invalid email or password. You can also sign in using Email OTP.',
    });
    return;
  }

  const incomingHash = hashPassword(password, user.passwordSalt);
  if (!safeEqualHex(incomingHash, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signSessionToken(user);
  res.json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
});

// Auth Route: Verify current session
app.get('/api/auth/me', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    user: {
      id: req.user!.sub,
      email: req.user!.email,
      name: req.user!.name,
    },
  });
});

// Initialize Gemini SDK with User-Agent header as required
const apiKey = process.env.GEMINI_API_KEY;
const isRealApiKey = apiKey && apiKey !== 'MY_GEMINI_API_KEY' && !apiKey.startsWith('MY_') && apiKey.length > 10;
const ai = isRealApiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// API Route: Smart Transaction Parser from Spoken English Text (Protected)
app.post('/api/parse-transaction', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { spokenText } = req.body;
    if (!spokenText || typeof spokenText !== 'string') {
      res.status(400).json({ error: 'spokenText is required' });
      return;
    }

    if (!ai) {
      const localResult = parseTransactionLocally(spokenText);
      res.json({
        success: true,
        ...localResult,
      });
      return;
    }

    const systemPrompt = `You are KASO, a specialized English financial assistant and transaction parser.
Your job is to analyze spoken English transcripts and extract structured transaction details.

Users frequently say things like:
- "I spent 100 on lunch" (Expense, Food, 100)
- "Received 5000 freelance payment" (Income, Other, 5000)
- "Paid 60 for cab ride in cash" (Expense, Transport, 60, Cash)
- "Got 45000 monthly salary" (Income, Salary, 45000)
- "Hotel bill 420 rs paid via card" (Expense, Food, 420, Card)
- "Bought groceries for 1450 at supermarket" (Expense, Shopping, 1450)
- "Paid 299 for mobile recharge via UPI" (Expense, Utilities, 299, UPI)

Return structured JSON with:
1. amount: positive number (e.g. 100.0). If multiple items, calculate the total amount or pick the primary transaction. If no amount detected, set null.
2. type: "EXPENSE" or "INCOME" or "UNKNOWN".
3. category: One of ["Food", "Transport", "Shopping", "Utilities", "Health", "Education", "Salary", "Entertainment", "Investments", "Other"].
4. description: A clear, concise title in English (e.g. "Meals at Restaurant", "Cab Ride", "Monthly Salary").
5. paymentMethod: One of ["UPI", "Cash", "Card", "Bank Transfer", "Other"]. If unspecified, guess realistically.
6. confirmationSpeech: A brief natural English confirmation sentence for text-to-speech (e.g., "Recorded ₹100 expense for food.").
7. confidence: number between 0.0 and 1.0.`;

    const prompt = `User spoken English transcript: "${spokenText}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            amount: { type: Type.NUMBER, description: 'Transaction amount in INR' },
            type: {
              type: Type.STRING,
              enum: ['EXPENSE', 'INCOME', 'UNKNOWN'],
              description: 'Transaction type',
            },
            category: {
              type: Type.STRING,
              enum: [
                'Food',
                'Transport',
                'Shopping',
                'Utilities',
                'Health',
                'Education',
                'Salary',
                'Entertainment',
                'Investments',
                'Other',
              ],
            },
            description: { type: Type.STRING },
            paymentMethod: {
              type: Type.STRING,
              enum: ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Other'],
            },
            confirmationSpeech: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
          },
          required: [
            'type',
            'category',
            'description',
            'paymentMethod',
            'confirmationSpeech',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({ success: true, ...parsed });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Error in /api/parse-transaction:', errorMsg);
    res.status(500).json({ error: errorMsg, fallback: true });
  }
});

// API Route: Financial Advisor / Insights in English (Protected)
app.post('/api/financial-advice', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { transactions, query } = req.body;

    if (!ai) {
      res.json({
        advice:
          'Track your expenses daily and monitor high-spending categories like dining out to maximize your monthly savings.',
      });
      return;
    }

    const summaryText = Array.isArray(transactions)
      ? transactions
          .slice(0, 30)
          .map(
            (t: { type: string; amount: number; category: string; note: string; createdAt: number }) =>
              `- [${t.type}] ₹${t.amount} (${t.category}): "${t.note}" on ${new Date(t.createdAt).toLocaleDateString()}`
          )
          .join('\n')
      : 'No transactions yet.';

    const systemPrompt = `You are KASO, a friendly and knowledgeable personal finance advisor.
You provide clear, empathetic, and actionable personal finance tips in English.
Keep advice concise, friendly, and structured (under 150 words).`;

    const userPrompt = `Recent transactions:
${summaryText}

User Question / Request: "${query || 'How am I doing financially and what advice do you have for my spending?'}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
      },
    });

    res.json({ advice: response.text });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error('Error in /api/financial-advice:', errorMsg);
    res.status(500).json({
      advice: 'Unable to connect to AI advisor right now. Please try again.',
      error: errorMsg,
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KASO server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer();
