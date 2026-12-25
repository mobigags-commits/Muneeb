import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import * as db from './server/database.ts';
import {
  AdCampaign,
  AffiliatePartner,
  Branch,
  Course,
  DonationRecord,
  PaymentReceipt,
  ReferralRecord,
  SiteSettings,
  SocialAccount,
  StudentRecord,
  TeacherApplication,
  WalletTransaction,
  ZTProduct,
} from './src/types';

dotenv.config();

const DATA_DIR = path.join(process.cwd(), 'data');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const TOKEN_SECRET_FILE = path.join(DATA_DIR, '.token-secret');

interface StoredAdminAuth {
  email: string;
  adminName: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface AdminTokenPayload {
  sub: string;
  email: string;
  adminName: string;
  role: 'owner';
  exp: number;
}

function getOrCreateTokenSecret(): string {
  if (process.env.ADMIN_TOKEN_SECRET && process.env.ADMIN_TOKEN_SECRET.trim().length >= 16) {
    return process.env.ADMIN_TOKEN_SECRET.trim();
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(TOKEN_SECRET_FILE)) {
    const existing = fs.readFileSync(TOKEN_SECRET_FILE, 'utf-8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(TOKEN_SECRET_FILE, generated, { encoding: 'utf-8', mode: 0o600 });
  return generated;
}

const TOKEN_SECRET = getOrCreateTokenSecret();

function readStoredAdminAuth(): StoredAdminAuth | null {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8'));
      if (parsed?.hash && parsed?.salt) return parsed;
    }
  } catch {
    // Ignore malformed file
  }
  return null;
}

function writeStoredAdminAuth(record: StoredAdminAuth): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), { encoding: 'utf-8', mode: 0o600 });
}

function isAdminConfigured(): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  return Boolean(envPass && envPass.length >= 6) || Boolean(readStoredAdminAuth());
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeCompareText(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf-8');
  const bBuf = Buffer.from(b, 'utf-8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function signAdminToken(payload: AdminTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): AdminTokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  if (!safeCompareText(providedSig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as AdminTokenPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

function sanitizeHttpUrl(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return fallback;
}

function cleanString(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanPositiveNumber(value: unknown, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  const payload = verifyAdminToken(token);
  if (!payload) {
    return res.status(401).json({
      success: false,
      error: 'Admin authentication required. Please sign in to the Admin Portal.',
    });
  }
  (req as Request & { admin?: AdminTokenPayload }).admin = payload;
  next();
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.set('trust proxy', 1);

  // Security & HTTPS Readiness Headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }
    next();
  });

  const defaultJsonParser = express.json({ limit: '2mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/backups/import') return next();
    return defaultJsonParser(req, res, next);
  });

  // Search Engine & Crawler Static Direct Endpoints
  app.get('/robots.txt', (_req, res) => {
    const robotsPath = fs.existsSync(path.join(process.cwd(), 'dist', 'robots.txt'))
      ? path.join(process.cwd(), 'dist', 'robots.txt')
      : path.join(process.cwd(), 'public', 'robots.txt');
    res.type('text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(robotsPath);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const sitemapPath = fs.existsSync(path.join(process.cwd(), 'dist', 'sitemap.xml'))
      ? path.join(process.cwd(), 'dist', 'sitemap.xml')
      : path.join(process.cwd(), 'public', 'sitemap.xml');
    res.type('application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(sitemapPath);
  });

  // PWA Manifest and Service Worker Endpoints
  app.get(['/site.webmanifest', '/manifest.webmanifest'], (_req, res) => {
    const manifestPath = fs.existsSync(path.join(process.cwd(), 'dist', 'site.webmanifest'))
      ? path.join(process.cwd(), 'dist', 'site.webmanifest')
      : fs.existsSync(path.join(process.cwd(), 'public', 'site.webmanifest'))
      ? path.join(process.cwd(), 'public', 'site.webmanifest')
      : path.join(process.cwd(), 'dist', 'manifest.webmanifest');
    res.type('application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(manifestPath);
  });

  app.get('/sw.js', (_req, res, next) => {
    const swPath = path.join(process.cwd(), 'dist', 'sw.js');
    if (fs.existsSync(swPath)) {
      res.type('application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.sendFile(swPath);
    }
    next();
  });

  // Initialize Gemini AI Client
  const aiClient = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

  // =========================================================================
  // ADMIN AUTHENTICATION & SECURITY ENDPOINTS
  // =========================================================================
  app.get('/api/admin/status', (_req, res) => {
    res.json({
      success: true,
      configured: isAdminConfigured(),
      envManaged: Boolean(process.env.ADMIN_PASSCODE?.trim()),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    try {
      if (isAdminConfigured()) {
        return res.status(403).json({
          success: false,
          error: 'Admin passcode is already configured. Please sign in.',
        });
      }
      const password = cleanString(req.body?.password || req.body?.pin, 128);
      const email = cleanString(req.body?.email, 120).toLowerCase() || 'mobigags@gmail.com';
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          error: 'Please choose an Admin password of at least 8 characters.',
        });
      }
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = hashPassword(password, salt);
      writeStoredAdminAuth({
        email,
        adminName: 'Muneeb Ur Rehman',
        salt,
        hash,
        updatedAt: new Date().toISOString(),
      });

      const exp = Date.now() + 24 * 60 * 60 * 1000;
      const token = signAdminToken({
        sub: 'owner',
        email,
        adminName: 'Muneeb Ur Rehman',
        role: 'owner',
        exp,
      });

      return res.json({
        success: true,
        token,
        admin: {
          adminName: 'Muneeb Ur Rehman',
          email,
          role: 'owner',
          expiresAt: new Date(exp).toISOString(),
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Admin setup failed';
      return res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/admin/login', (req, res) => {
    try {
      const cleanEmail = cleanString(req.body?.email, 120).toLowerCase();
      const inputCredential = cleanString(req.body?.password || req.body?.pin, 128);

      if (!inputCredential) {
        return res.status(400).json({ success: false, error: 'Password or security passcode is required.' });
      }

      if (!isAdminConfigured()) {
        return res.status(400).json({
          success: false,
          needsSetup: true,
          error: 'Admin security is not initialized yet. Please complete initial Admin Setup.',
        });
      }

      let validCred = false;
      let resolvedEmail = cleanEmail || 'mobigags@gmail.com';
      let adminName = 'Muneeb Ur Rehman';

      const stored = readStoredAdminAuth();
      if (stored) {
        const candidateHash = hashPassword(inputCredential, stored.salt);
        const emailMatches = !cleanEmail || cleanEmail === stored.email || cleanEmail === 'mobigags@gmail.com';
        if (emailMatches && safeCompareText(candidateHash, stored.hash)) {
          validCred = true;
          resolvedEmail = stored.email;
          adminName = stored.adminName;
        }
      }

      const envPass = process.env.ADMIN_PASSCODE?.trim();
      if (!validCred && envPass) {
        const emailAllowed = !cleanEmail || cleanEmail === 'mobigags@gmail.com';
        if (emailAllowed && safeCompareText(inputCredential, envPass)) {
          validCred = true;
        }
      }

      if (!validCred) {
        return res.status(401).json({
          success: false,
          error: 'Invalid Admin email or password. Access denied.',
        });
      }

      const exp = Date.now() + 24 * 60 * 60 * 1000;
      const token = signAdminToken({
        sub: 'owner',
        email: resolvedEmail,
        adminName,
        role: 'owner',
        exp,
      });

      return res.json({
        success: true,
        token,
        admin: {
          adminName,
          email: resolvedEmail,
          role: 'owner',
          expiresAt: new Date(exp).toISOString(),
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      return res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/admin/verify', (req, res) => {
    try {
      const token = cleanString(req.body?.token || extractBearerToken(req), 1024);
      const payload = verifyAdminToken(token);
      if (payload) {
        return res.json({
          success: true,
          valid: true,
          admin: {
            adminName: payload.adminName,
            email: payload.email,
            role: payload.role,
          },
        });
      }
      return res.json({ success: true, valid: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verification error';
      return res.status(500).json({ success: false, error: msg });
    }
  });

  // =========================================================================
  // CLOUD DATABASE & PERSISTENCE REST API ENDPOINTS
  // =========================================================================

  app.get('/api/data', (_req, res) => {
    try {
      const data = db.getDatabase();
      res.json({
        success: true,
        data,
        storage: 'Server Cloud Persistent Store (data/database.json)',
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to fetch database';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.get('/api/health', (_req, res) => {
    try {
      const currentDb = db.getDatabase();
      res.json({
        status: 'ok',
        academy: 'Shaheen Al Zaitoon Online Quran Academy',
        storageType: 'Server Persistent Cloud Storage',
        stats: {
          paymentsCount: currentDb.payments.length,
          studentsCount: currentDb.students.length,
          coursesCount: currentDb.courses.length,
          applicationsCount: currentDb.applications.length,
          contactsCount: currentDb.contactMessages.length,
          donationsCount: currentDb.donations.length,
        },
        serverTime: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Health check failed';
      res.status(500).json({ status: 'error', error: msg });
    }
  });

  // 3. Site Settings Update (Admin Protected)
  app.put('/api/settings', requireAdminAuth, (req, res) => {
    try {
      const allowed: Partial<SiteSettings> = {};
      if (typeof req.body.academyName === 'string') allowed.academyName = cleanString(req.body.academyName, 120);
      if (typeof req.body.ownerName === 'string') allowed.ownerName = cleanString(req.body.ownerName, 100);
      if (typeof req.body.headOfficeCity === 'string') allowed.headOfficeCity = cleanString(req.body.headOfficeCity, 80);
      if (typeof req.body.contactNumber === 'string') allowed.contactNumber = cleanString(req.body.contactNumber, 30);
      if (typeof req.body.whatsappNumber === 'string') allowed.whatsappNumber = cleanString(req.body.whatsappNumber, 30);
      if (typeof req.body.easyPaisaAccountTitle === 'string') allowed.easyPaisaAccountTitle = cleanString(req.body.easyPaisaAccountTitle, 100);
      if (typeof req.body.easyPaisaAccountNumber === 'string') allowed.easyPaisaAccountNumber = cleanString(req.body.easyPaisaAccountNumber, 30);
      if (typeof req.body.motherMemorialName === 'string') allowed.motherMemorialName = cleanString(req.body.motherMemorialName, 100);
      if (typeof req.body.motherMemorialUrdu === 'string') allowed.motherMemorialUrdu = cleanString(req.body.motherMemorialUrdu, 120);
      if (typeof req.body.heroHeadline === 'string') allowed.heroHeadline = cleanString(req.body.heroHeadline, 200);
      if (typeof req.body.heroSubheadline === 'string') allowed.heroSubheadline = cleanString(req.body.heroSubheadline, 400);
      if (typeof req.body.noticeBannerText === 'string') allowed.noticeBannerText = cleanString(req.body.noticeBannerText, 300);
      if (typeof req.body.facebookGroupUrl === 'string') {
        const safeUrl = sanitizeHttpUrl(req.body.facebookGroupUrl);
        if (safeUrl) allowed.facebookGroupUrl = safeUrl;
      }
      if (typeof req.body.facebookGroupName === 'string') allowed.facebookGroupName = cleanString(req.body.facebookGroupName, 160);
      if (typeof req.body.facebookGroupDescription === 'string') allowed.facebookGroupDescription = cleanString(req.body.facebookGroupDescription, 400);
      if (req.body.facebookGroupMembers !== undefined) {
        allowed.facebookGroupMembers = Math.round(cleanPositiveNumber(req.body.facebookGroupMembers, 92400));
      }

      const updated = db.updateSiteSettings(allowed);
      res.json({ success: true, settings: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update settings';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 4. Payments API
  app.post('/api/payments', (req, res) => {
    try {
      const studentName = cleanString(req.body?.studentName, 120);
      const transactionId = cleanString(req.body?.transactionId, 100);
      const ALLOWED_PAYMENT_METHODS: PaymentReceipt['paymentMethod'][] = [
        'EasyPaisa',
        'JazzCash',
        'Meezan Bank',
        'Bank Alfalah',
        'HBL',
        'SadaPay',
        'NayaPay',
        'International Wire',
        'Card / Stripe',
        'PayPal',
        'Remittance (Western Union/MoneyGram)',
        'Bank Transfer',
        'Other',
      ];
      const rawMethod = cleanString(req.body?.paymentMethod, 60);
      const amountPKR = cleanPositiveNumber(req.body?.amountPKR, 0);
      if (!studentName || amountPKR <= 0 || !transactionId || !rawMethod) {
        return res.status(400).json({
          success: false,
          error: 'Valid studentName, positive amountPKR, transactionId, and paymentMethod are required',
        });
      }
      const paymentMethod: PaymentReceipt['paymentMethod'] = (ALLOWED_PAYMENT_METHODS as string[]).includes(rawMethod)
        ? (rawMethod as PaymentReceipt['paymentMethod'])
        : 'Other';

      const receipt = db.addPayment({
        id: cleanString(req.body?.id, 60) || `pay-${Date.now()}`,
        studentName,
        courseTitle: cleanString(req.body?.courseTitle, 140) || 'Quran Academy Tuition',
        amountPKR,
        amountUSD: cleanPositiveNumber(req.body?.amountUSD, Math.round(amountPKR / 280)),
        paymentMethod,
        senderAccountOrPhone: cleanString(req.body?.senderAccountOrPhone || req.body?.senderPhone, 60) || 'Verified Sender',
        transactionId,
        date: new Date().toISOString().split('T')[0],
        status: 'Pending Verification',
        notes: cleanString(req.body?.notes, 300),
      });
      res.json({ success: true, payment: receipt });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to record payment';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/payments/:id', requireAdminAuth, (req, res) => {
    try {
      const status = req.body?.status;
      if (status !== 'Approved' && status !== 'Pending Verification' && status !== 'Rejected') {
        return res.status(400).json({ success: false, error: 'Valid payment status is required' });
      }
      const updated = db.updatePaymentStatus(req.params.id, status);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Payment receipt not found' });
      }
      res.json({ success: true, payment: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update payment status';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/payments/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deletePayment(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete payment';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 5. Students / Admissions API
  app.post('/api/students', (req, res) => {
    try {
      const name = cleanString(req.body?.name, 120);
      if (!name) {
        return res.status(400).json({ success: false, error: 'Student name is required' });
      }
      const student = db.addStudent({
        id: cleanString(req.body?.id, 60) || `s-${Date.now()}`,
        name,
        guardianName: cleanString(req.body?.guardianName, 120) || name,
        courseId: cleanString(req.body?.courseId, 60) || 'c1',
        teacherId: cleanString(req.body?.teacherId, 60) || 't1',
        attendanceRate: Math.min(100, Math.round(cleanPositiveNumber(req.body?.attendanceRate, 100))),
        progressPercent: Math.min(100, Math.round(cleanPositiveNumber(req.body?.progressPercent, 0))),
        currentPara: Math.min(30, Math.max(1, Math.round(cleanPositiveNumber(req.body?.currentPara, 1)))),
        feeStatus: 'Pending',
        lastClassDate: new Date().toISOString().split('T')[0],
        joinDate: new Date().toISOString().split('T')[0],
      });
      res.json({ success: true, student });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add student';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/students/:id', requireAdminAuth, (req, res) => {
    try {
      const allowed: Partial<StudentRecord> = {};
      if (typeof req.body.name === 'string') allowed.name = cleanString(req.body.name, 120);
      if (typeof req.body.guardianName === 'string') allowed.guardianName = cleanString(req.body.guardianName, 120);
      if (typeof req.body.courseId === 'string') allowed.courseId = cleanString(req.body.courseId, 60);
      if (typeof req.body.teacherId === 'string') allowed.teacherId = cleanString(req.body.teacherId, 60);
      if (req.body.attendanceRate !== undefined) allowed.attendanceRate = Math.min(100, cleanPositiveNumber(req.body.attendanceRate, 100));
      if (req.body.progressPercent !== undefined) allowed.progressPercent = Math.min(100, cleanPositiveNumber(req.body.progressPercent, 0));
      if (req.body.currentPara !== undefined) allowed.currentPara = Math.min(30, Math.max(1, cleanPositiveNumber(req.body.currentPara, 1)));
      if (req.body.feeStatus === 'Paid' || req.body.feeStatus === 'Pending' || req.body.feeStatus === 'Overdue') {
        allowed.feeStatus = req.body.feeStatus;
      }

      const updated = db.updateStudentRecord(req.params.id, allowed);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Student not found' });
      }
      res.json({ success: true, student: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update student';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/students/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteStudentRecord(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete student';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 6. Courses Catalog API (Admin Protected)
  app.post('/api/courses', requireAdminAuth, (req, res) => {
    try {
      const title = cleanString(req.body?.title, 160);
      if (!title) {
        return res.status(400).json({ success: false, error: 'Course title is required' });
      }
      const VALID_CATEGORIES: Course['category'][] = ['qaida', 'tajweed', 'hifz', 'translation', 'ladies', 'kids', 'arabic'];
      const VALID_LEVELS: Course['level'][] = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];
      const VALID_AUDIENCES: Course['targetAudience'][] = ['Children', 'Adults', 'Ladies', 'Everyone'];

      const category: Course['category'] = VALID_CATEGORIES.includes(req.body?.category) ? req.body.category : 'tajweed';
      const level: Course['level'] = VALID_LEVELS.includes(req.body?.level) ? req.body.level : 'All Levels';
      const targetAudience: Course['targetAudience'] = VALID_AUDIENCES.includes(req.body?.targetAudience) ? req.body.targetAudience : 'Everyone';

      const newCourse: Course = {
        id: cleanString(req.body?.id, 60) || `course-${Date.now()}`,
        title,
        titleUrdu: cleanString(req.body?.titleUrdu, 160) || undefined,
        titleArabic: cleanString(req.body?.titleArabic, 160) || undefined,
        category,
        description: cleanString(req.body?.description, 600) || '1-on-1 Live Online Quran Program.',
        duration: cleanString(req.body?.duration, 80) || '6 Months',
        level,
        targetAudience,
        feePKR: cleanPositiveNumber(req.body?.feePKR, 19600),
        feeUSD: cleanPositiveNumber(req.body?.feeUSD, 70),
        image: sanitizeHttpUrl(req.body?.image, '/images/quran-study-hero.jpg'),
        features: Array.isArray(req.body?.features)
          ? req.body.features.map((f: unknown) => cleanString(f, 120)).filter(Boolean)
          : ['1-on-1 Live Class', 'Certified Qari'],
        syllabus: Array.isArray(req.body?.syllabus)
          ? req.body.syllabus.map((s: unknown) => cleanString(s, 140)).filter(Boolean)
          : ['Foundational Module'],
        isVisible: req.body?.isVisible !== false,
        displayOrder: req.body?.displayOrder !== undefined ? Math.round(cleanPositiveNumber(req.body.displayOrder, 1)) : 1,
        customBadge: cleanString(req.body?.customBadge, 60) || undefined,
      };
      const course = db.addCourse(newCourse);
      res.json({ success: true, course });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add course';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/courses/reorder', requireAdminAuth, (req, res) => {
    try {
      const orderedIds = Array.isArray(req.body?.orderedIds)
        ? req.body.orderedIds.map((id: unknown) => cleanString(id, 60)).filter(Boolean)
        : [];
      if (orderedIds.length === 0) {
        return res.status(400).json({ success: false, error: 'orderedIds array is required' });
      }
      const courses = db.reorderCourses(orderedIds);
      res.json({ success: true, courses });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to reorder courses';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/courses/reset', requireAdminAuth, (_req, res) => {
    try {
      const courses = db.resetCoursesToDefault();
      res.json({ success: true, courses });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to reset courses';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/courses/:id', requireAdminAuth, (req, res) => {
    try {
      const VALID_CATEGORIES: Course['category'][] = ['qaida', 'tajweed', 'hifz', 'translation', 'ladies', 'kids', 'arabic'];
      const VALID_LEVELS: Course['level'][] = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];
      const VALID_AUDIENCES: Course['targetAudience'][] = ['Children', 'Adults', 'Ladies', 'Everyone'];

      const allowed: Partial<Course> = {};
      if (typeof req.body.title === 'string') allowed.title = cleanString(req.body.title, 160);
      if (typeof req.body.titleUrdu === 'string') allowed.titleUrdu = cleanString(req.body.titleUrdu, 160) || undefined;
      if (typeof req.body.titleArabic === 'string') allowed.titleArabic = cleanString(req.body.titleArabic, 160) || undefined;
      if (VALID_CATEGORIES.includes(req.body.category)) allowed.category = req.body.category;
      if (VALID_LEVELS.includes(req.body.level)) allowed.level = req.body.level;
      if (VALID_AUDIENCES.includes(req.body.targetAudience)) allowed.targetAudience = req.body.targetAudience;
      if (typeof req.body.description === 'string') allowed.description = cleanString(req.body.description, 600);
      if (typeof req.body.duration === 'string') allowed.duration = cleanString(req.body.duration, 80);
      if (req.body.feePKR !== undefined) allowed.feePKR = cleanPositiveNumber(req.body.feePKR, 19600);
      if (req.body.feeUSD !== undefined) allowed.feeUSD = cleanPositiveNumber(req.body.feeUSD, 70);
      if (typeof req.body.image === 'string') allowed.image = sanitizeHttpUrl(req.body.image, '/images/quran-study-hero.jpg');
      if (Array.isArray(req.body.features)) {
        allowed.features = req.body.features.map((f: unknown) => cleanString(f, 120)).filter(Boolean);
      }
      if (Array.isArray(req.body.syllabus)) {
        allowed.syllabus = req.body.syllabus.map((s: unknown) => cleanString(s, 140)).filter(Boolean);
      }
      if (typeof req.body.isVisible === 'boolean') allowed.isVisible = req.body.isVisible;
      if (req.body.displayOrder !== undefined) allowed.displayOrder = Math.round(cleanPositiveNumber(req.body.displayOrder, 1));
      if (typeof req.body.customBadge === 'string') allowed.customBadge = cleanString(req.body.customBadge, 60) || undefined;

      const course = db.updateCourse(req.params.id, allowed);
      if (!course) {
        return res.status(404).json({ success: false, error: 'Course not found' });
      }
      res.json({ success: true, course });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update course';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/courses/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteCourse(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete course';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 6b. Branches API (Admin Protected)
  app.post('/api/branches', requireAdminAuth, (req, res) => {
    try {
      const name = cleanString(req.body?.name, 140);
      const city = cleanString(req.body?.city, 80);
      const country = cleanString(req.body?.country, 80);
      if (!name || !city || !country) {
        return res.status(400).json({ success: false, error: 'Branch name, city, and country are required' });
      }
      const newBranch: Branch = {
        id: cleanString(req.body?.id, 60) || `b-${Date.now()}`,
        name,
        city,
        country,
        address: cleanString(req.body?.address, 240) || `${city}, ${country}`,
        phone: cleanString(req.body?.phone, 40) || '03447956085',
        email: cleanString(req.body?.email, 120) || 'info@shaheenalzaitoon.com',
        manager: cleanString(req.body?.manager, 100) || 'Regional Coordinator',
        isHeadquarters: Boolean(req.body?.isHeadquarters ?? req.body?.isHeadOffice),
        activeStudents: Math.round(cleanPositiveNumber(req.body?.activeStudents, 0)),
      };
      const branch = db.addBranch(newBranch);
      res.json({ success: true, branch });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add branch';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/branches/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteBranch(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete branch';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 7. Teacher Applications (Careers) API
  app.post('/api/careers', (req, res) => {
    try {
      const applicantName = cleanString(req.body?.applicantName || req.body?.fullName, 120);
      const phone = cleanString(req.body?.phone, 30);
      const qualification = cleanString(req.body?.qualification, 160);
      if (!applicantName || !phone) {
        return res.status(400).json({ success: false, error: 'Applicant name and phone number are required' });
      }
      const requestedSalary = cleanPositiveNumber(req.body?.expectedSalaryPKR, 50000);
      const appRecord = db.addTeacherApplication({
        id: cleanString(req.body?.id, 60) || `app-${Date.now()}`,
        applicantName,
        fullName: cleanString(req.body?.fullName, 120) || applicantName,
        phone,
        alternatePhone: cleanString(req.body?.alternatePhone, 30),
        email: cleanString(req.body?.email, 120),
        cnic: cleanString(req.body?.cnic, 30),
        qualification: qualification || 'Shahadat-ul-Aalamiyyah',
        experienceYears: Math.round(cleanPositiveNumber(req.body?.experienceYears, 1)),
        gender: req.body?.gender === 'Female' ? 'Female' : 'Male',
        city: cleanString(req.body?.city, 80) || 'Rawalpindi',
        status: 'Pending Review',
        date: new Date().toISOString().split('T')[0],
        appliedDate: new Date().toISOString().split('T')[0],
        expectedSalaryPKR: Math.max(requestedSalary, 50000),
        approvedSalaryPKR: 50000,
        paymentMethod: req.body?.paymentMethod === 'JazzCash' || req.body?.paymentMethod === 'Meezan Bank' || req.body?.paymentMethod === 'Bank Transfer' ? req.body.paymentMethod : 'EasyPaisa',
        accountTitle: cleanString(req.body?.accountTitle, 120) || applicantName,
        accountNumber: cleanString(req.body?.accountNumber, 60) || phone,
        bankName: cleanString(req.body?.bankName, 80) || 'EasyPaisa Wallet',
        teachingShift: cleanString(req.body?.teachingShift, 120) || 'Evening Shift (8 Hours • 1 Hour Break)',
        salaryAgreementAgreed: true,
      });
      res.json({ success: true, application: appRecord });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to submit application';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/careers/:id', requireAdminAuth, (req, res) => {
    try {
      const status = req.body?.status as TeacherApplication['status'];
      if (!['Pending Review', 'Audition Scheduled', 'Accepted', 'Rejected'].includes(status)) {
        return res.status(400).json({ success: false, error: 'Valid application status is required' });
      }
      const updated = db.updateTeacherApplication(req.params.id, status);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Application not found' });
      }
      res.json({ success: true, application: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update application';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/careers/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteTeacherApplication(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete application';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 8. Contact & Help Desk Messages API
  app.post('/api/contact', (req, res) => {
    try {
      const name = cleanString(req.body?.name, 120);
      const message = cleanString(req.body?.message, 2000);
      if (!name || !message) {
        return res.status(400).json({ success: false, error: 'Name and message are required' });
      }
      const msg = db.addContactMessage({
        id: cleanString(req.body?.id, 60) || `msg-${Date.now()}`,
        name,
        email: cleanString(req.body?.email, 120),
        phone: cleanString(req.body?.phone, 30),
        subject: cleanString(req.body?.subject, 160) || 'Quran Academy Inquiry',
        message,
        date: new Date().toISOString().split('T')[0],
        status: 'Unread',
      });
      res.json({ success: true, message: msg });
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Failed to save contact message';
      res.status(500).json({ success: false, error: errMsg });
    }
  });

  app.put('/api/contact/:id', requireAdminAuth, (req, res) => {
    try {
      const updated = db.markContactMessageReplied(req.params.id);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Message not found' });
      }
      res.json({ success: true, message: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update message';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/contact/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteContactMessage(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete message';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 9. Donations & Sadaqah Jariyah API
  app.post('/api/donations', (req, res) => {
    try {
      const amountPKR = cleanPositiveNumber(req.body?.amountPKR, 0);
      const transactionId = cleanString(req.body?.transactionId, 100);
      if (amountPKR <= 0 || !transactionId) {
        return res.status(400).json({ success: false, error: 'Valid positive amount and transaction ID are required' });
      }
      const donation = db.addDonation({
        id: cleanString(req.body?.id, 60) || `don-${Date.now()}`,
        donorName: cleanString(req.body?.donorName, 120) || 'Anonymous Donor',
        amountPKR,
        amountUSD: cleanPositiveNumber(req.body?.amountUSD, Math.round(amountPKR / 280)),
        paymentMethod: cleanString(req.body?.paymentMethod, 60) || 'EasyPaisa',
        transactionId: transactionId.toUpperCase(),
        purpose: cleanString(req.body?.purpose, 200) || 'Sadaqah Jariyah & Orphan Fund',
        date: new Date().toISOString().split('T')[0],
        status: 'Pending Verification',
      });
      res.json({ success: true, donation });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to record donation';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/donations/:id', requireAdminAuth, (req, res) => {
    try {
      const status = req.body?.status as DonationRecord['status'];
      if (status !== 'Approved' && status !== 'Pending Verification') {
        return res.status(400).json({ success: false, error: 'Valid donation status is required' });
      }
      const updated = db.updateDonationStatus(req.params.id, status);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Donation not found' });
      }
      res.json({ success: true, donation: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update donation';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/donations/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteDonation(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete donation';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 10. ZT Marketplace Products API (Admin Protected)
  app.post('/api/zt-products', requireAdminAuth, (req, res) => {
    try {
      const name = cleanString(req.body?.name, 140);
      const pricePKR = cleanPositiveNumber(req.body?.pricePKR, 0);
      if (!name || pricePKR <= 0) {
        return res.status(400).json({ success: false, error: 'Product name and positive price are required' });
      }
      const product: ZTProduct = {
        id: cleanString(req.body?.id, 60) || `zt-${Date.now()}`,
        name,
        category: req.body?.category || 'Dates & Honey',
        pricePKR,
        originalPricePKR: cleanPositiveNumber(req.body?.originalPricePKR, pricePKR),
        image: sanitizeHttpUrl(req.body?.image, '/images/zaitoon-organic-goods.jpg'),
        description: cleanString(req.body?.description, 500) || 'Pure quality Islamic product.',
        inStock: req.body?.inStock !== false,
        isFeatured: Boolean(req.body?.isFeatured),
        rating: Math.min(5, Math.max(1, cleanPositiveNumber(req.body?.rating, 5))),
      };
      const saved = db.addZTProduct(product);
      res.json({ success: true, product: saved });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add product';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/zt-products/:id', requireAdminAuth, (req, res) => {
    try {
      const allowed: Partial<ZTProduct> = {};
      if (typeof req.body.name === 'string') allowed.name = cleanString(req.body.name, 140);
      if (req.body.pricePKR !== undefined) allowed.pricePKR = cleanPositiveNumber(req.body.pricePKR, 100);
      if (req.body.originalPricePKR !== undefined) allowed.originalPricePKR = cleanPositiveNumber(req.body.originalPricePKR, 100);
      if (typeof req.body.description === 'string') allowed.description = cleanString(req.body.description, 500);
      if (typeof req.body.inStock === 'boolean') allowed.inStock = req.body.inStock;
      if (typeof req.body.isFeatured === 'boolean') allowed.isFeatured = req.body.isFeatured;
      if (typeof req.body.image === 'string') allowed.image = sanitizeHttpUrl(req.body.image, '/images/zaitoon-organic-goods.jpg');

      const product = db.updateZTProduct(req.params.id, allowed);
      if (!product) {
        return res.status(404).json({ success: false, error: 'Product not found' });
      }
      res.json({ success: true, product });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update product';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/zt-products/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteZTProduct(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete product';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 11. Marriage Bureau Proposals API
  app.post('/api/matrimonial', (req, res) => {
    try {
      const gender = req.body?.gender === 'Female' ? 'Female' : req.body?.gender === 'Male' ? 'Male' : null;
      const age = Math.round(cleanPositiveNumber(req.body?.age, 0));
      const profession = cleanString(req.body?.profession, 120);
      const city = cleanString(req.body?.city, 80);
      if (!gender || age < 18 || age > 90 || !profession || !city) {
        return res.status(400).json({ success: false, error: 'Valid profile fields (gender, age 18+, profession, city) are required' });
      }
      const profile = db.addMatrimonialProfile({
        id: cleanString(req.body?.id, 60) || `mat-${Date.now()}`,
        code: cleanString(req.body?.code, 30) || `SZA-M-${Math.floor(1000 + Math.random() * 9000)}`,
        gender,
        age,
        maritalStatus: cleanString(req.body?.maritalStatus, 40) as 'Single / Unmarried' | 'Divorced' | 'Widowed' || 'Single / Unmarried',
        profession,
        city,
        country: cleanString(req.body?.country, 80) || 'Pakistan',
        qualification: cleanString(req.body?.qualification, 120) || 'Bachelors',
        sectSilsila: cleanString(req.body?.sectSilsila, 80) || 'Sunni / Hanafi',
        verified: false,
        description: cleanString(req.body?.description, 500) || 'Practicing Muslim seeking pious spouse.',
        contactPerson: cleanString(req.body?.contactPerson, 120) || 'Family / Shaheen Bureau Representative',
      });
      res.json({ success: true, profile });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add proposal';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/matrimonial/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteMatrimonialProfile(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete proposal';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 12. Ad Campaigns API (Admin Protected for CRUD; metric tracking public with allowlist)
  app.post('/api/ads', requireAdminAuth, (req, res) => {
    try {
      const title = cleanString(req.body?.title, 160);
      const targetBrand = cleanString(req.body?.targetBrand, 80);
      if (!title || !targetBrand) {
        return res.status(400).json({ success: false, error: 'Ad title and target brand are required' });
      }
      const adPayload: AdCampaign = {
        id: cleanString(req.body?.id, 60) || `ad-${Date.now()}`,
        title,
        targetBrand: targetBrand as AdCampaign['targetBrand'],
        placement: (req.body?.placement || 'In-feed Featured') as AdCampaign['placement'],
        imageUrl: sanitizeHttpUrl(req.body?.imageUrl, '/images/quran-study-hero.jpg'),
        linkUrl: sanitizeHttpUrl(req.body?.linkUrl, '/'),
        impressions: 0,
        clicks: 0,
        leads: 0,
        conversions: 0,
        status: req.body?.status === 'Paused' ? 'Paused' : 'Active',
        pkrSpent: 0,
        pkrRevenue: 0,
        campaignType: req.body?.campaignType || 'Free Social Post',
        budgetPKR: cleanPositiveNumber(req.body?.budgetPKR, 0),
        paymentStatus: req.body?.paymentStatus || 'Free',
        platforms: Array.isArray(req.body?.platforms) ? req.body.platforms : ['Website Banner'],
        headline: cleanString(req.body?.headline, 160) || title,
        description: cleanString(req.body?.description, 600),
        ctaText: cleanString(req.body?.ctaText, 60) || 'Learn More',
        scheduleDate: cleanString(req.body?.scheduleDate, 30) || new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString().split('T')[0],
      };
      const ad = db.addAdCampaign(adPayload);
      res.json({ success: true, ad });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add ad campaign';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/ads/:id', requireAdminAuth, (req, res) => {
    try {
      const allowed: Partial<AdCampaign> = {};
      if (typeof req.body.title === 'string') allowed.title = cleanString(req.body.title, 160);
      if (
        req.body.status === 'Active' ||
        req.body.status === 'Paused' ||
        req.body.status === 'Scheduled' ||
        req.body.status === 'Completed' ||
        req.body.status === 'Draft'
      ) {
        allowed.status = req.body.status;
      }
      if (typeof req.body.ctaText === 'string') allowed.ctaText = cleanString(req.body.ctaText, 60);
      if (typeof req.body.linkUrl === 'string') allowed.linkUrl = sanitizeHttpUrl(req.body.linkUrl, '/');
      if (req.body.budgetPKR !== undefined) allowed.budgetPKR = cleanPositiveNumber(req.body.budgetPKR, 0);

      const ad = db.updateAdCampaign(req.params.id, allowed);
      if (!ad) {
        return res.status(404).json({ success: false, error: 'Ad campaign not found' });
      }
      res.json({ success: true, ad });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update ad campaign';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/ads/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteAdCampaign(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete ad campaign';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/ads/:id/metric', (req, res) => {
    try {
      const metric = req.body?.metric;
      if (metric !== 'click' && metric !== 'impression' && metric !== 'lead') {
        return res.status(400).json({ success: false, error: 'Invalid metric type' });
      }
      const success = db.recordAdMetric(req.params.id, metric);
      res.json({ success });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Metric recording error';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 13. Referrals & Affiliates API
  app.post('/api/referrals', (req, res) => {
    try {
      const referrerName = cleanString(req.body?.referrerName, 120);
      const referredUser = cleanString(req.body?.referredUser || req.body?.referredName, 120);
      if (!referrerName || !referredUser) {
        return res.status(400).json({ success: false, error: 'Referrer and referred user names are required' });
      }
      const refPayload: ReferralRecord = {
        id: cleanString(req.body?.id, 60) || `ref-${Date.now()}`,
        referrerName,
        referralCode: cleanString(req.body?.referralCode, 40) || `SZA-${Date.now().toString().slice(-5)}`,
        referredUser,
        brand: (req.body?.brand || req.body?.referredService || 'Quran Academy') as ReferralRecord['brand'],
        rewardStatus: 'Pending',
        rewardAmountPKR: cleanPositiveNumber(req.body?.rewardAmountPKR ?? req.body?.commissionEarnedPKR, 1500),
        date: new Date().toISOString().split('T')[0],
      };
      const ref = db.addReferral(refPayload);
      res.json({ success: true, referral: ref });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add referral';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/affiliates', (req, res) => {
    try {
      const name = cleanString(req.body?.name, 120);
      const websiteOrChannel = cleanString(req.body?.websiteOrChannel || req.body?.channel || req.body?.phone, 120);
      if (!name || !websiteOrChannel) {
        return res.status(400).json({ success: false, error: 'Partner name and website/channel are required' });
      }
      const affPayload: AffiliatePartner = {
        id: cleanString(req.body?.id, 60) || `aff-${Date.now()}`,
        name,
        websiteOrChannel,
        commissionTier: req.body?.commissionTier === 'Gold 15%' || req.body?.commissionTier === 'Platinum 20%' ? req.body.commissionTier : 'Standard 10%',
        totalEarnedPKR: Math.round(cleanPositiveNumber(req.body?.totalEarnedPKR, 0)),
        status: req.body?.status === 'Pending Approval' ? 'Pending Approval' : 'Active',
      };
      const aff = db.addAffiliatePartner(affPayload);
      res.json({ success: true, affiliate: aff });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add affiliate';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 14. Social Accounts API (Admin Protected)
  app.post('/api/social-accounts', requireAdminAuth, (req, res) => {
    try {
      const platform = req.body?.platform;
      const name = cleanString(req.body?.name || req.body?.accountName, 120);
      if (!platform || !name) {
        return res.status(400).json({ success: false, error: 'Platform and account name are required' });
      }
      const accPayload: SocialAccount = {
        id: cleanString(req.body?.id, 60) || `soc-${Date.now()}`,
        platform,
        name,
        handleOrId: cleanString(req.body?.handleOrId || req.body?.accountHandle, 120) || name,
        followersOrMembers: Math.round(cleanPositiveNumber(req.body?.followersOrMembers ?? req.body?.followersCount, 0)),
        isConnected: Boolean(req.body?.isConnected),
        autoPostEnabled: Boolean(req.body?.autoPostEnabled),
        avatarUrl: typeof req.body?.avatarUrl === 'string' ? sanitizeHttpUrl(req.body.avatarUrl, '/images/islamic-community-banner.jpg') : undefined,
        category: cleanString(req.body?.category, 80) || undefined,
      };
      const acc = db.addSocialAccount(accPayload);
      res.json({ success: true, account: acc });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to add social account';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/social-accounts/:id', requireAdminAuth, (req, res) => {
    try {
      const allowed: Partial<SocialAccount> = {};
      if (typeof req.body.isConnected === 'boolean') allowed.isConnected = req.body.isConnected;
      if (typeof req.body.autoPostEnabled === 'boolean') allowed.autoPostEnabled = req.body.autoPostEnabled;
      const acc = db.updateSocialAccount(req.params.id, allowed);
      if (!acc) {
        return res.status(404).json({ success: false, error: 'Social account not found' });
      }
      res.json({ success: true, account: acc });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update social account';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 15. Newsletter Subscription API
  app.post('/api/newsletter', (req, res) => {
    try {
      const email = cleanString(req.body?.email, 160).toLowerCase();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ success: false, error: 'Valid email address is required' });
      }
      const sub = db.addNewsletterSubscriber(email);
      res.json({ success: true, subscriber: sub });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to subscribe';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/newsletter/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteNewsletterSubscriber(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete subscriber';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // 16. Digital Wallet Deposits & Withdrawals API
  app.post('/api/wallet', (req, res) => {
    try {
      const userName = cleanString(req.body?.userName, 120);
      const userPhone = cleanString(req.body?.userPhone, 30);
      const amountPKR = cleanPositiveNumber(req.body?.amountPKR, 0);
      const type = req.body?.type;
      const method = req.body?.method || 'EasyPaisa';

      if (!userName || !userPhone || amountPKR <= 0 || (type !== 'deposit' && type !== 'withdraw')) {
        return res.status(400).json({
          success: false,
          error: 'Valid userName, userPhone, positive amountPKR, and type (deposit/withdraw) are required',
        });
      }
      const tx = db.addWalletTransaction({
        id: cleanString(req.body?.id, 60) || `wtx-${Date.now()}`,
        type,
        userName,
        userPhone,
        userEmail: cleanString(req.body?.userEmail, 120),
        amountPKR,
        method,
        accountTitle: cleanString(req.body?.accountTitle, 120) || userName,
        accountNumberOrIban: cleanString(req.body?.accountNumberOrIban, 80) || userPhone,
        transactionId: cleanString(req.body?.transactionId, 100) || (type === 'deposit' ? `DEP-${Date.now().toString().slice(-6)}` : undefined),
        purpose: cleanString(req.body?.purpose, 160) || (type === 'deposit' ? 'Wallet Deposit' : 'Commission Withdrawal'),
        status: 'Pending Verification',
        date: new Date().toISOString().split('T')[0],
        notes: cleanString(req.body?.notes, 300),
        adminResponse: '',
      });
      res.json({ success: true, transaction: tx });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to record wallet transaction';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.put('/api/wallet/:id', requireAdminAuth, (req, res) => {
    try {
      const status = req.body?.status as WalletTransaction['status'];
      const adminResponse = cleanString(req.body?.adminResponse, 300);
      if (!['Pending Verification', 'Approved', 'Completed', 'Rejected', 'Processing'].includes(status)) {
        return res.status(400).json({ success: false, error: 'Valid wallet transaction status is required' });
      }
      const updated = db.updateWalletTransactionStatus(req.params.id, status, adminResponse);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Wallet transaction not found' });
      }
      res.json({ success: true, transaction: updated });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update wallet transaction';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/wallet/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteWalletTransaction(req.params.id);
      res.json({ success: deleted });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete wallet transaction';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // =========================================================================
  // COMPLETE WEBSITE BACKUP & RESTORE SYSTEM (ALL 20 MODULES)
  // =========================================================================

  app.get('/api/backups', requireAdminAuth, (_req, res) => {
    try {
      const backups = db.listBackups();
      const stats = db.getBackupStats();
      res.json({ success: true, backups, stats });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to list backups';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/backups', requireAdminAuth, (req, res) => {
    try {
      const admin = (req as Request & { admin?: AdminTokenPayload }).admin;
      const label = cleanString(req.body?.label, 120);
      const backup = db.createBackup({
        label: label || `Manual Backup (${new Date().toISOString().split('T')[0]})`,
        type: 'manual',
        createdBy: admin?.email || 'admin',
        clientPreferences: req.body?.clientPreferences,
      });
      const stats = db.getBackupStats();
      res.status(201).json({ success: true, backup, stats });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to create backup';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/backups/export-live', requireAdminAuth, (req, res) => {
    try {
      const admin = (req as Request & { admin?: AdminTokenPayload }).admin;
      const label = cleanString(req.body?.label, 120) || `Live Full Backup (${new Date().toISOString().split('T')[0]})`;
      const envelope = db.buildLiveBackupEnvelope({
        label,
        type: 'manual',
        createdBy: admin?.email || 'admin',
        clientPreferences: req.body?.clientPreferences,
      });
      const safeFile = `${envelope.backupId}.json`.replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(JSON.stringify(envelope, null, 2));
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to export backup';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post(
    '/api/backups/import',
    requireAdminAuth,
    express.json({ limit: '10mb' }),
    (req, res) => {
      try {
        const admin = (req as Request & { admin?: AdminTokenPayload }).admin;
        const mode = req.body?.mode === 'restore' ? 'restore' : 'save';
        const label = cleanString(req.body?.label, 120);
        const backupPayload = req.body?.payload;

        if (!backupPayload || typeof backupPayload !== 'object') {
          return res.status(400).json({ success: false, error: 'Missing backup JSON payload.' });
        }

        if (mode === 'restore') {
          const result = db.restoreBackupFromPayload(backupPayload, {
            label: label || undefined,
            createdBy: admin?.email || 'admin',
          });
          if (!result.success) {
            return res.status(400).json({ success: false, error: result.error || 'Restore failed.' });
          }
          return res.json({
            success: true,
            mode: 'restore',
            restored: result.restored,
            safetyBackup: result.safetyBackup,
            data: result.data,
            clientPreferences: result.clientPreferences,
            stats: db.getBackupStats(),
          });
        }

        const saved = db.saveUploadedBackup(backupPayload, {
          label: label || undefined,
          createdBy: admin?.email || 'admin',
        });
        if (saved.error || !saved.meta) {
          return res.status(400).json({ success: false, error: saved.error || 'Invalid backup file.' });
        }
        return res.status(201).json({
          success: true,
          mode: 'save',
          backup: saved.meta,
          stats: db.getBackupStats(),
        });
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Failed to import backup';
        res.status(500).json({ success: false, error: msg });
      }
    }
  );

  app.get('/api/backups/:id/download', requireAdminAuth, (req, res) => {
    try {
      const found = db.getBackupById(req.params.id);
      if (!found) {
        return res.status(404).json({ success: false, error: 'Backup snapshot not found.' });
      }
      const safeFile = `${found.meta.id}.json`.replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(JSON.stringify(found.envelope, null, 2));
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to download backup';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/backups/:id/restore', requireAdminAuth, (req, res) => {
    try {
      const admin = (req as Request & { admin?: AdminTokenPayload }).admin;
      const result = db.restoreBackupById(req.params.id, admin?.email || 'admin');
      if (!result.success) {
        return res.status(400).json({ success: false, error: result.error || 'Failed to restore backup.' });
      }
      res.json({
        success: true,
        restored: result.restored,
        safetyBackup: result.safetyBackup,
        data: result.data,
        clientPreferences: result.clientPreferences,
        stats: db.getBackupStats(),
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to restore backup';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.delete('/api/backups/:id', requireAdminAuth, (req, res) => {
    try {
      const deleted = db.deleteBackup(req.params.id);
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Backup snapshot not found.' });
      }
      res.json({ success: true, stats: db.getBackupStats() });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to delete backup';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // Google AdSense ads.txt Dedicated Endpoint
  app.get('/ads.txt', (_req, res) => {
    const pubId = process.env.VITE_GOOGLE_ADSENSE_PUB_ID || 'pub-7550936944889241';
    const sanitizedPub = pubId.replace(/^ca-/, '');
    const adsTxtContent = [
      '# ads.txt - Google AdSense Authorized Digital Sellers',
      '# Ecosystem: Shaheen Al Zaitoon Network',
      `google.com, ${sanitizedPub}, DIRECT, f08c47fec0942fa0`,
      '',
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(adsTxtContent);
  });

  // =========================================================================
  // GEMINI AI ENDPOINTS (gemini-4-hydrogen, server-side API key)
  // =========================================================================

  // AI Quran Learning Assistant & Tajweed Helper
  app.post('/api/gemini/quran-assistant', async (req, res) => {
    try {
      const prompt = cleanString(req.body?.prompt, 2000);
      const language = cleanString(req.body?.language, 10) || 'en';

      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

      if (!aiClient) {
        return res.status(500).json({
          error: 'Academy assistant service is not configured. Please configure GEMINI_API_KEY or contact Official WhatsApp: 03447956085.',
        });
      }

      const systemInstruction = `You are the official Academy Support Desk representative for Shaheen Al Zaitoon Online Quran Academy, founded by Muneeb Ur Rehman in Rawalpindi, Pakistan as Sadaqah Jariyah and Isal-e-Sawab for Zaitoon Bibi.
Never state or imply that you are an AI, bot, or virtual language model. You represent the official support desk team from Rawalpindi HQ.
Your role is to respectfully guide students and parents on Quran recitation, Noorani Qaida, Tajweed rules (Makharij, Ghunnah, Ikhfa, Idgham), Hifz revision tips, course recommendations, fee payment via EasyPaisa (03447956085), 3 shifts of 8 hours with 1-hour mandatory breaks, and general Islamic studies.
Always answer with utmost respect, humility, Islamic greetings (Assalamu Alaikum), and accurate helpful guidance in ${language === 'ur' ? 'Urdu' : language === 'ar' ? 'Arabic' : 'English'}.`;

      const geminiResponse = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      res.json({ response: geminiResponse.text || 'Assalamu Alaikum! How can I assist your Quranic journey today?' });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to generate response';
      console.error('Gemini API Error:', error);
      res.status(500).json({
        error: 'Failed to generate response',
        details: msg,
      });
    }
  });

  // AI Course Recommender Route
  app.post('/api/gemini/course-recommender', async (req, res) => {
    try {
      const age = cleanString(req.body?.age, 20);
      const level = cleanString(req.body?.level, 80);
      const goal = cleanString(req.body?.goal, 200);
      const gender = cleanString(req.body?.gender, 20);

      if (!aiClient) {
        return res.status(500).json({
          error: 'Course advisor service is not configured. Please configure GEMINI_API_KEY.',
        });
      }

      const prompt = `Student Profile: Age: ${age}, Current Level: ${level}, Goal: ${goal}, Gender: ${gender}. Recommend the best course from Shaheen Al Zaitoon Online Quran Academy and explain why in 3 brief, encouraging sentences.`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: 'You are an expert Islamic academic advisor for Shaheen Al Zaitoon Quran Academy.',
        },
      });

      res.json({ recommendation: response.text || 'Noorani Qaida & Tajweed Basics' });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to recommend course';
      res.status(500).json({ error: 'Failed to recommend course', details: msg });
    }
  });

  // AI Ad & Copy Generator Route
  app.post('/api/gemini/ad-generator', async (req, res) => {
    try {
      const businessOrProduct = cleanString(req.body?.businessOrProduct, 160);
      const targetAudience = cleanString(req.body?.targetAudience, 160);
      const objective = cleanString(req.body?.objective, 160);
      const platform = cleanString(req.body?.platform, 120);
      const tone = cleanString(req.body?.tone, 80);

      if (!aiClient) {
        return res.status(500).json({
          error: 'Ad Copy Studio requires GEMINI_API_KEY to be configured on the server.',
        });
      }

      const prompt = `You are a digital advertising copywriter specializing in multi-platform social media ads (Facebook, Instagram, WhatsApp, Web Banners, Google Ads).
Business/Product Name: "${businessOrProduct || 'Shaheen Al Zaitoon Ecosystem'}"
Target Audience Goal: "${targetAudience || 'General Audience'}"
Campaign Objective: "${objective || 'Lead Generation & Sales'}"
Target Platform: "${platform || 'Multi-Channel Social & Web'}"
Tone of Voice: "${tone || 'Professional & Engaging'}"

Generate a JSON object with:
- "headline": Punchy, high-converting ad headline (under 12 words)
- "description": High-converting ad copy description / caption (2-4 paragraphs with clear benefits)
- "ctaText": Powerful call-to-action button text
- "targetAudience": Object containing:
  - "locations": array of top 4 targeted cities/countries
  - "ageRange": optimal age range string (e.g. "20-45")
  - "interests": array of 4 key interest tags
  - "demographics": string describing target customer profile
- "aiOptimizations": array of 3 actionable suggestions to improve CTR and conversions.

Respond ONLY with valid JSON.`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const jsonText = response.text || '{}';
      const parsed = JSON.parse(jsonText);
      res.json(parsed);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'AI service unavailable';
      console.error('AI Ad Generator Error:', error);
      res.status(500).json({
        error: 'Failed to generate ad copy',
        details: msg,
      });
    }
  });

  // AI Chat & Marketing Copy Generator Route
  app.post('/api/ai-chat', async (req, res) => {
    try {
      const userPrompt = cleanString(req.body?.message || req.body?.prompt, 2000);

      if (!userPrompt) {
        return res.status(400).json({ error: 'Prompt or message is required' });
      }

      if (!aiClient) {
        return res.status(500).json({
          error: 'Assistant service requires GEMINI_API_KEY configuration. WhatsApp: 03447956085.',
        });
      }

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction:
            'You are an expert Islamic copywriter and communications advisor for Shaheen Al Zaitoon Online Quran Academy & Ecosystem (Rawalpindi, Pakistan). Provide respectful, engaging, well-formatted Islamic text with WhatsApp contact (03447956085) and EasyPaisa payment info when relevant.',
        },
      });

      res.json({ response: response.text || 'Assalamu Alaikum! Shaheen Al Zaitoon Academy is at your service.' });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to generate response';
      console.error('AI Chat Error:', error);
      res.status(500).json({ error: 'Failed to generate response', details: msg });
    }
  });

  // Vite Middleware handling frontend app
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '1y',
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Run automatic daily backup check on startup and every 6 hours
  const initialAuto = db.maybeRunAutoBackup();
  if (initialAuto) {
    console.log(`[Backup] Automatic daily snapshot created: ${initialAuto.id}`);
  }
  const autoBackupTimer = setInterval(() => {
    const created = db.maybeRunAutoBackup();
    if (created) {
      console.log(`[Backup] Scheduled snapshot created: ${created.id}`);
    }
  }, 6 * 60 * 60 * 1000);
  if (typeof autoBackupTimer.unref === 'function') {
    autoBackupTimer.unref();
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shaheen Al Zaitoon Academy server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
