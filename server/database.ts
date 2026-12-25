import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  initialAnnouncements,
  initialBlogPosts,
  initialBranches,
  initialCertificates,
  initialCourses,
  initialPayments,
  initialSiteSettings,
  initialStudentRecords,
  initialTeachers,
  initialZTProducts,
  initialMatrimonialProfiles,
  initialAdCampaigns,
  initialReferrals,
  initialAffiliatePartners,
  initialSocialAccounts,
  initialWalletTransactions,
} from '../src/data/initialData';
import {
  AcademyDataPayload,
  BackupClientPreferences,
  BackupCounts,
  BackupEnvelope,
  BackupMetadata,
  BackupStats,
  BackupType,
  Course,
  PaymentReceipt,
  SiteSettings,
  StudentRecord,
  Teacher,
  Branch,
  ZTProduct,
  MatrimonialProfile,
  AdCampaign,
  ReferralRecord,
  AffiliatePartner,
  SocialAccount,
  TeacherApplication,
  ContactMessage,
  DonationRecord,
  NewsletterSubscriber,
  Announcement,
  BlogPost,
  CertificateRecord,
  WalletTransaction,
} from '../src/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const BACKUP_DIR = path.resolve(DATA_DIR, 'backups');
const MAX_BACKUP_RETENTION = 30;
const AUTO_BACKUP_INTERVAL_HOURS = 24;
const SAFE_BACKUP_ID_REGEX = /^backup-[a-zA-Z0-9._-]{4,80}$/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Ensure data & backup directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

function getDefaultData(): AcademyDataPayload {
  return {
    siteSettings: initialSiteSettings,
    courses: initialCourses,
    teachers: initialTeachers,
    branches: initialBranches,
    students: initialStudentRecords,
    payments: initialPayments,
    announcements: initialAnnouncements,
    blogPosts: initialBlogPosts,
    certificates: initialCertificates,
    ztProducts: initialZTProducts,
    matrimonialProfiles: initialMatrimonialProfiles,
    adCampaigns: initialAdCampaigns,
    referrals: initialReferrals,
    affiliatePartners: initialAffiliatePartners,
    socialAccounts: initialSocialAccounts,
    applications: [
      {
        id: 'app-sample-1',
        applicantName: 'Qari Muhammad Bilal',
        fullName: 'Qari Muhammad Bilal',
        phone: '03001234567',
        email: 'bilal.quran@gmail.com',
        qualification: 'Hafiz-e-Quran with Tajweed Sanad',
        experienceYears: 4,
        gender: 'Male',
        city: 'Rawalpindi',
        status: 'Audition Scheduled',
        date: '2026-08-10',
        appliedDate: '2026-08-10',
        expectedSalaryPKR: 50000,
        approvedSalaryPKR: 50000,
        paymentMethod: 'EasyPaisa',
        teacherSalaryGrade: 'Grade 1 (Rs. 50,000 Entry)',
        salaryAgreementAgreed: true,
      },
    ],
    contactMessages: [
      {
        id: 'msg-sample-1',
        name: 'Dr. Tariq Mahmood',
        email: 'tariq.uk@yahoo.com',
        phone: '+44 7700 900077',
        subject: 'Quran Classes for my 2 children in London',
        message: 'Assalamu Alaikum, we need UK time zone evening classes (5 PM BST) for Noorani Qaida.',
        date: '2026-08-12',
        status: 'Replied',
      },
    ],
    donations: [
      {
        id: 'don-sample-1',
        donorName: 'Overseas Pakistani Brother (Dubai)',
        amountPKR: 25000,
        amountUSD: 90,
        paymentMethod: 'Meezan Bank Raast',
        transactionId: 'RST9817264510',
        purpose: 'Orphan Quran Student Sponsorship',
        date: '2026-08-01',
        status: 'Approved',
      },
    ],
    subscribers: [
      {
        id: 'sub-sample-1',
        email: 'info@shaheenalzaitoon.com',
        date: '2026-08-01',
      },
    ],
    walletTransactions: initialWalletTransactions,
    lastUpdated: new Date().toISOString(),
  };
}

let cachedData: AcademyDataPayload | null = null;

export function getDatabase(): AcademyDataPayload {
  if (cachedData) return cachedData;

  try {
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, 'utf-8');
      if (content.trim()) {
        const parsed = JSON.parse(content);
        // Merge with default schema in case new fields were added
        cachedData = {
          ...getDefaultData(),
          ...parsed,
          siteSettings: {
            ...initialSiteSettings,
            ...(parsed.siteSettings || {}),
          },
          walletTransactions: parsed.walletTransactions && Array.isArray(parsed.walletTransactions)
            ? parsed.walletTransactions
            : initialWalletTransactions,
        };
        return cachedData!;
      }
    }
  } catch (error) {
    console.error('Error reading database file, resetting to defaults:', error);
  }

  // If file doesn't exist or failed to load, initialize with defaults
  const initial = getDefaultData();
  saveDatabase(initial);
  cachedData = initial;
  return initial;
}

export function saveDatabase(data: AcademyDataPayload): boolean {
  try {
    data.lastUpdated = new Date().toISOString();
    const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
    cachedData = data;
    return true;
  } catch (error) {
    console.error('Failed to write database file:', error);
    return false;
  }
}

// Specific atomic operations for forms

export function updateSiteSettings(settings: Partial<SiteSettings>): SiteSettings {
  const db = getDatabase();
  db.siteSettings = { ...db.siteSettings, ...settings };
  saveDatabase(db);
  return db.siteSettings;
}

export function addPayment(payment: PaymentReceipt): PaymentReceipt {
  const db = getDatabase();
  // Check duplicate transaction ID
  const existingIdx = db.payments.findIndex(
    (p) => p.transactionId && p.transactionId.toLowerCase() === payment.transactionId.toLowerCase()
  );
  if (existingIdx >= 0) {
    // Update existing
    db.payments[existingIdx] = { ...db.payments[existingIdx], ...payment };
    saveDatabase(db);
    return db.payments[existingIdx];
  }

  db.payments.unshift(payment);
  saveDatabase(db);
  return payment;
}

export function updatePaymentStatus(id: string, status: 'Approved' | 'Pending Verification' | 'Rejected'): PaymentReceipt | null {
  const db = getDatabase();
  const payment = db.payments.find((p) => p.id === id);
  if (payment) {
    payment.status = status;
    saveDatabase(db);
    return payment;
  }
  return null;
}

export function addStudent(student: StudentRecord): StudentRecord {
  const db = getDatabase();
  db.students.unshift(student);
  saveDatabase(db);
  return student;
}

export function addCourse(course: Course): Course {
  const db = getDatabase();
  db.courses.unshift(course);
  saveDatabase(db);
  return course;
}

export function updateCourse(id: string, updated: Partial<Course>): Course | null {
  const db = getDatabase();
  const idx = db.courses.findIndex((c) => c.id === id);
  if (idx >= 0) {
    db.courses[idx] = { ...db.courses[idx], ...updated };
    saveDatabase(db);
    return db.courses[idx];
  }
  return null;
}

export function deleteCourse(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.courses.length;
  db.courses = db.courses.filter((c) => c.id !== id);
  if (db.courses.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function reorderCourses(orderedIds: string[]): Course[] {
  const db = getDatabase();
  const courseMap = new Map<string, Course>();
  for (const c of db.courses) {
    courseMap.set(c.id, c);
  }
  const reordered: Course[] = [];
  orderedIds.forEach((id, idx) => {
    const found = courseMap.get(id);
    if (found) {
      reordered.push({ ...found, displayOrder: idx + 1 });
      courseMap.delete(id);
    }
  });
  let tailIdx = reordered.length + 1;
  for (const remaining of courseMap.values()) {
    reordered.push({ ...remaining, displayOrder: tailIdx++ });
  }
  db.courses = reordered;
  saveDatabase(db);
  return db.courses;
}

export function resetCoursesToDefault(): Course[] {
  const db = getDatabase();
  // Take safety snapshot before resetting catalog
  createBackup({
    label: 'Auto safety backup before resetting courses',
    type: 'pre-reset',
    createdBy: 'system',
  });
  db.courses = initialCourses.map((c, idx) => ({
    ...c,
    isVisible: true,
    displayOrder: idx + 1,
  }));
  saveDatabase(db);
  return db.courses;
}

export function addTeacher(teacher: Teacher): Teacher {
  const db = getDatabase();
  db.teachers.unshift(teacher);
  saveDatabase(db);
  return teacher;
}

export function addBranch(branch: Branch): Branch {
  const db = getDatabase();
  db.branches.unshift(branch);
  saveDatabase(db);
  return branch;
}

export function updateBranch(id: string, updated: Partial<Branch>): Branch | null {
  const db = getDatabase();
  const idx = db.branches.findIndex((b) => b.id === id);
  if (idx >= 0) {
    db.branches[idx] = { ...db.branches[idx], ...updated };
    saveDatabase(db);
    return db.branches[idx];
  }
  return null;
}

export function deleteBranch(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.branches.length;
  db.branches = db.branches.filter((b) => b.id !== id);
  if (db.branches.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function addZTProduct(product: ZTProduct): ZTProduct {
  const db = getDatabase();
  db.ztProducts.unshift(product);
  saveDatabase(db);
  return product;
}

export function updateZTProduct(id: string, updated: Partial<ZTProduct>): ZTProduct | null {
  const db = getDatabase();
  const idx = db.ztProducts.findIndex((p) => p.id === id);
  if (idx >= 0) {
    db.ztProducts[idx] = { ...db.ztProducts[idx], ...updated };
    saveDatabase(db);
    return db.ztProducts[idx];
  }
  return null;
}

export function deleteZTProduct(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.ztProducts.length;
  db.ztProducts = db.ztProducts.filter((p) => p.id !== id);
  if (db.ztProducts.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function addMatrimonialProfile(profile: MatrimonialProfile): MatrimonialProfile {
  const db = getDatabase();
  db.matrimonialProfiles.unshift(profile);
  saveDatabase(db);
  return profile;
}

export function deleteMatrimonialProfile(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.matrimonialProfiles.length;
  db.matrimonialProfiles = db.matrimonialProfiles.filter((p) => p.id !== id);
  if (db.matrimonialProfiles.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function addAdCampaign(ad: AdCampaign): AdCampaign {
  const db = getDatabase();
  db.adCampaigns.unshift(ad);
  saveDatabase(db);
  return ad;
}

export function updateAdCampaign(id: string, updated: Partial<AdCampaign>): AdCampaign | null {
  const db = getDatabase();
  const idx = db.adCampaigns.findIndex((a) => a.id === id);
  if (idx >= 0) {
    db.adCampaigns[idx] = { ...db.adCampaigns[idx], ...updated };
    saveDatabase(db);
    return db.adCampaigns[idx];
  }
  return null;
}

export function deleteAdCampaign(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.adCampaigns.length;
  db.adCampaigns = db.adCampaigns.filter((a) => a.id !== id);
  if (db.adCampaigns.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function recordAdMetric(id: string, metric: 'click' | 'impression' | 'lead'): boolean {
  const db = getDatabase();
  const ad = db.adCampaigns.find((a) => a.id === id);
  if (ad) {
    if (metric === 'click') ad.clicks = (ad.clicks || 0) + 1;
    else if (metric === 'impression') ad.impressions = (ad.impressions || 0) + 1;
    else if (metric === 'lead') ad.leads = (ad.leads || 0) + 1;
    saveDatabase(db);
    return true;
  }
  return false;
}

export function addReferral(ref: ReferralRecord): ReferralRecord {
  const db = getDatabase();
  db.referrals.unshift(ref);
  saveDatabase(db);
  return ref;
}

export function addAffiliatePartner(aff: AffiliatePartner): AffiliatePartner {
  const db = getDatabase();
  db.affiliatePartners.unshift(aff);
  saveDatabase(db);
  return aff;
}

export function addSocialAccount(acc: SocialAccount): SocialAccount {
  const db = getDatabase();
  db.socialAccounts.unshift(acc);
  saveDatabase(db);
  return acc;
}

export function updateSocialAccount(id: string, updated: Partial<SocialAccount>): SocialAccount | null {
  const db = getDatabase();
  const idx = db.socialAccounts.findIndex((s) => s.id === id);
  if (idx >= 0) {
    db.socialAccounts[idx] = { ...db.socialAccounts[idx], ...updated };
    saveDatabase(db);
    return db.socialAccounts[idx];
  }
  return null;
}

export function addTeacherApplication(app: TeacherApplication): TeacherApplication {
  const db = getDatabase();
  db.applications.unshift(app);
  saveDatabase(db);
  return app;
}

export function updateTeacherApplication(id: string, status: TeacherApplication['status']): TeacherApplication | null {
  const db = getDatabase();
  const app = db.applications.find((a) => a.id === id);
  if (app) {
    app.status = status;
    saveDatabase(db);
    return app;
  }
  return null;
}

export function addContactMessage(msg: ContactMessage): ContactMessage {
  const db = getDatabase();
  db.contactMessages.unshift(msg);
  saveDatabase(db);
  return msg;
}

export function markContactMessageReplied(id: string): ContactMessage | null {
  const db = getDatabase();
  const msg = db.contactMessages.find((m) => m.id === id);
  if (msg) {
    msg.status = 'Replied';
    saveDatabase(db);
    return msg;
  }
  return null;
}

export function addDonation(donation: DonationRecord): DonationRecord {
  const db = getDatabase();
  db.donations.unshift(donation);
  saveDatabase(db);
  return donation;
}

export function addNewsletterSubscriber(email: string): NewsletterSubscriber {
  const db = getDatabase();
  const cleanEmail = email.trim().toLowerCase();
  const existing = db.subscribers.find((s) => s.email.toLowerCase() === cleanEmail);
  if (existing) return existing;

  const sub: NewsletterSubscriber = {
    id: `sub-${Date.now()}`,
    email: cleanEmail,
    date: new Date().toISOString().split('T')[0],
  };
  db.subscribers.unshift(sub);
  saveDatabase(db);
  return sub;
}

export function deleteNewsletterSubscriber(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.subscribers.length;
  db.subscribers = db.subscribers.filter((s) => s.id !== id && s.email !== id);
  if (db.subscribers.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

// Digital Wallet & Financial Ledger Operations
export function addWalletTransaction(tx: WalletTransaction): WalletTransaction {
  const db = getDatabase();
  // Duplicate transactionId check for deposits
  if (tx.transactionId) {
    const existing = db.walletTransactions.find(
      (t) => t.transactionId && t.transactionId.toLowerCase() === tx.transactionId?.toLowerCase()
    );
    if (existing) {
      return existing;
    }
  }
  db.walletTransactions.unshift(tx);
  saveDatabase(db);
  return tx;
}

export function updateWalletTransactionStatus(
  id: string,
  status: WalletTransaction['status'],
  adminResponse?: string
): WalletTransaction | null {
  const db = getDatabase();
  const tx = db.walletTransactions.find((t) => t.id === id);
  if (tx) {
    tx.status = status;
    if (adminResponse !== undefined) {
      tx.adminResponse = adminResponse;
    }
    saveDatabase(db);
    return tx;
  }
  return null;
}

export function deleteWalletTransaction(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.walletTransactions.length;
  db.walletTransactions = db.walletTransactions.filter((t) => t.id !== id);
  if (db.walletTransactions.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

// Complete CRUD Operations for Records
export function updateStudentRecord(id: string, updated: Partial<StudentRecord>): StudentRecord | null {
  const db = getDatabase();
  const idx = db.students.findIndex((s) => s.id === id);
  if (idx >= 0) {
    db.students[idx] = { ...db.students[idx], ...updated };
    saveDatabase(db);
    return db.students[idx];
  }
  return null;
}

export function deleteStudentRecord(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.students.length;
  db.students = db.students.filter((s) => s.id !== id);
  if (db.students.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function deletePayment(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.payments.length;
  db.payments = db.payments.filter((p) => p.id !== id);
  if (db.payments.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function deleteTeacherApplication(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.applications.length;
  db.applications = db.applications.filter((a) => a.id !== id);
  if (db.applications.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function deleteContactMessage(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.contactMessages.length;
  db.contactMessages = db.contactMessages.filter((m) => m.id !== id);
  if (db.contactMessages.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function updateDonationStatus(id: string, status: DonationRecord['status']): DonationRecord | null {
  const db = getDatabase();
  const donation = db.donations.find((d) => d.id === id);
  if (donation) {
    donation.status = status;
    saveDatabase(db);
    return donation;
  }
  return null;
}

export function deleteDonation(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.donations.length;
  db.donations = db.donations.filter((d) => d.id !== id);
  if (db.donations.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function resetDatabaseToDefaults(): AcademyDataPayload {
  // Always keep a safety backup before resetting database
  createBackup({
    label: 'Auto safety backup before database reset',
    type: 'pre-reset',
    createdBy: 'system',
  });
  const initial = getDefaultData();
  saveDatabase(initial);
  return initial;
}

// =========================================================================
// COMPLETE BACKUP & RESTORE SYSTEM (ALL 20 MODULES + CLIENT PREFERENCES)
// =========================================================================

function ensureBackupDir(): void {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

function sanitizeBackupId(rawId: string): string | null {
  if (typeof rawId !== 'string') return null;
  const trimmed = rawId.trim().replace(/\.json$/i, '');
  if (!SAFE_BACKUP_ID_REGEX.test(trimmed)) return null;
  if (trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\')) return null;
  return trimmed;
}

function resolveBackupFilePath(backupId: string): string | null {
  const safeId = sanitizeBackupId(backupId);
  if (!safeId) return null;
  const resolved = path.resolve(BACKUP_DIR, `${safeId}.json`);
  if (!resolved.startsWith(BACKUP_DIR + path.sep)) return null;
  return resolved;
}

function stripDangerousKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      clean[key] = stripDangerousKeys(val);
    }
    return clean as T;
  }
  return input;
}

function sanitizeClientPreferences(prefs: unknown): BackupClientPreferences | undefined {
  if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) return undefined;
  const raw = stripDangerousKeys(prefs as Record<string, unknown>);
  const safe: BackupClientPreferences = {};
  if (raw.theme === 'dark' || raw.theme === 'light') safe.theme = raw.theme;
  if (raw.language === 'en' || raw.language === 'ur' || raw.language === 'ar') safe.language = raw.language;
  if (typeof raw.cookieConsent === 'string' && raw.cookieConsent.length <= 40) {
    safe.cookieConsent = raw.cookieConsent;
  }
  if (typeof raw.appFeePaid === 'boolean') safe.appFeePaid = raw.appFeePaid;
  if (raw.customCoursePlan && typeof raw.customCoursePlan === 'object' && !Array.isArray(raw.customCoursePlan)) {
    const plan = raw.customCoursePlan as Record<string, unknown>;
    safe.customCoursePlan = {
      courseIds: Array.isArray(plan.courseIds)
        ? plan.courseIds.filter((id): id is string => typeof id === 'string').slice(0, 50)
        : [],
      preferredShift: typeof plan.preferredShift === 'string' ? plan.preferredShift.slice(0, 120) : '',
      customNotes: typeof plan.customNotes === 'string' ? plan.customNotes.slice(0, 1000) : '',
    };
  }
  if (raw.securityPrefs && typeof raw.securityPrefs === 'object' && !Array.isArray(raw.securityPrefs)) {
    const sp = raw.securityPrefs as Record<string, unknown>;
    safe.securityPrefs = {
      twoFactorEnabled: Boolean(sp.twoFactorEnabled),
      localLockConfigured: Boolean(sp.localLockConfigured),
      updatedAt: typeof sp.updatedAt === 'string' ? sp.updatedAt.slice(0, 50) : undefined,
    };
  }
  return Object.keys(safe).length > 0 ? safe : undefined;
}

export function computeCounts(data: AcademyDataPayload): { counts: BackupCounts; totalRecords: number } {
  const counts: BackupCounts = {
    courses: Array.isArray(data.courses) ? data.courses.length : 0,
    teachers: Array.isArray(data.teachers) ? data.teachers.length : 0,
    branches: Array.isArray(data.branches) ? data.branches.length : 0,
    students: Array.isArray(data.students) ? data.students.length : 0,
    payments: Array.isArray(data.payments) ? data.payments.length : 0,
    announcements: Array.isArray(data.announcements) ? data.announcements.length : 0,
    blogPosts: Array.isArray(data.blogPosts) ? data.blogPosts.length : 0,
    certificates: Array.isArray(data.certificates) ? data.certificates.length : 0,
    ztProducts: Array.isArray(data.ztProducts) ? data.ztProducts.length : 0,
    matrimonialProfiles: Array.isArray(data.matrimonialProfiles) ? data.matrimonialProfiles.length : 0,
    adCampaigns: Array.isArray(data.adCampaigns) ? data.adCampaigns.length : 0,
    referrals: Array.isArray(data.referrals) ? data.referrals.length : 0,
    affiliatePartners: Array.isArray(data.affiliatePartners) ? data.affiliatePartners.length : 0,
    socialAccounts: Array.isArray(data.socialAccounts) ? data.socialAccounts.length : 0,
    applications: Array.isArray(data.applications) ? data.applications.length : 0,
    contactMessages: Array.isArray(data.contactMessages) ? data.contactMessages.length : 0,
    donations: Array.isArray(data.donations) ? data.donations.length : 0,
    subscribers: Array.isArray(data.subscribers) ? data.subscribers.length : 0,
    walletTransactions: Array.isArray(data.walletTransactions) ? data.walletTransactions.length : 0,
  };
  const totalRecords = Object.values(counts).reduce((acc, n) => acc + n, 0);
  return { counts, totalRecords };
}

function computeDataChecksum(data: AcademyDataPayload): string {
  return crypto.createHash('sha256').update(JSON.stringify(data), 'utf-8').digest('hex');
}

function generateBackupId(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}-${pad(
    now.getUTCHours()
  )}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}`;
  const rand = crypto.randomBytes(3).toString('hex');
  return `backup-${stamp}-${rand}`;
}

function normalizeAcademyPayload(candidate: unknown): AcademyDataPayload | null {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
  const cleaned = stripDangerousKeys(candidate as Record<string, unknown>);
  const defaults = getDefaultData();

  const mustBeObject = cleaned.siteSettings === undefined || (cleaned.siteSettings && typeof cleaned.siteSettings === 'object' && !Array.isArray(cleaned.siteSettings));
  if (!mustBeObject) return null;

  const arrayKeys: (keyof AcademyDataPayload)[] = [
    'courses',
    'teachers',
    'branches',
    'students',
    'payments',
    'announcements',
    'blogPosts',
    'certificates',
    'ztProducts',
    'matrimonialProfiles',
    'adCampaigns',
    'referrals',
    'affiliatePartners',
    'socialAccounts',
    'applications',
    'contactMessages',
    'donations',
    'subscribers',
    'walletTransactions',
  ];

  let recognizedModules = cleaned.siteSettings ? 1 : 0;
  for (const key of arrayKeys) {
    if (cleaned[key] !== undefined) {
      if (!Array.isArray(cleaned[key])) return null;
      recognizedModules++;
    }
  }
  if (recognizedModules === 0) return null;

  const merged: AcademyDataPayload = {
    siteSettings: {
      ...defaults.siteSettings,
      ...((cleaned.siteSettings as Partial<SiteSettings>) || {}),
    },
    courses: (cleaned.courses as Course[]) ?? defaults.courses,
    teachers: (cleaned.teachers as Teacher[]) ?? defaults.teachers,
    branches: (cleaned.branches as Branch[]) ?? defaults.branches,
    students: (cleaned.students as StudentRecord[]) ?? defaults.students,
    payments: (cleaned.payments as PaymentReceipt[]) ?? defaults.payments,
    announcements: (cleaned.announcements as Announcement[]) ?? defaults.announcements,
    blogPosts: (cleaned.blogPosts as BlogPost[]) ?? defaults.blogPosts,
    certificates: (cleaned.certificates as CertificateRecord[]) ?? defaults.certificates,
    ztProducts: (cleaned.ztProducts as ZTProduct[]) ?? defaults.ztProducts,
    matrimonialProfiles: (cleaned.matrimonialProfiles as MatrimonialProfile[]) ?? defaults.matrimonialProfiles,
    adCampaigns: (cleaned.adCampaigns as AdCampaign[]) ?? defaults.adCampaigns,
    referrals: (cleaned.referrals as ReferralRecord[]) ?? defaults.referrals,
    affiliatePartners: (cleaned.affiliatePartners as AffiliatePartner[]) ?? defaults.affiliatePartners,
    socialAccounts: (cleaned.socialAccounts as SocialAccount[]) ?? defaults.socialAccounts,
    applications: (cleaned.applications as TeacherApplication[]) ?? defaults.applications,
    contactMessages: (cleaned.contactMessages as ContactMessage[]) ?? defaults.contactMessages,
    donations: (cleaned.donations as DonationRecord[]) ?? defaults.donations,
    subscribers: (cleaned.subscribers as NewsletterSubscriber[]) ?? defaults.subscribers,
    walletTransactions: (cleaned.walletTransactions as WalletTransaction[]) ?? defaults.walletTransactions,
    lastUpdated: new Date().toISOString(),
  };

  return merged;
}

export function buildLiveBackupEnvelope(options?: {
  label?: string;
  type?: BackupType;
  createdBy?: string;
  clientPreferences?: unknown;
  backupId?: string;
}): BackupEnvelope {
  const rawDb = getDatabase();
  const dataSnapshot: AcademyDataPayload = JSON.parse(JSON.stringify(rawDb));
  const { counts, totalRecords } = computeCounts(dataSnapshot);
  const checksum = computeDataChecksum(dataSnapshot);
  const type: BackupType = options?.type || 'manual';
  const label = (options?.label || '').trim().slice(0, 120) || (
    type === 'auto'
      ? 'Automatic Daily Backup'
      : type === 'pre-restore'
      ? 'Automatic Safety Backup (Before Restore)'
      : type === 'pre-reset'
      ? 'Automatic Safety Backup (Before Reset)'
      : 'Full Manual Backup'
  );
  const clientPreferences = sanitizeClientPreferences(options?.clientPreferences);

  return {
    format: 'shaheen-al-zaitoon-full-backup',
    version: '2.0',
    backupId: options?.backupId || generateBackupId(),
    label,
    type,
    createdAt: new Date().toISOString(),
    createdBy: (options?.createdBy || 'admin').slice(0, 120),
    checksum,
    counts,
    totalRecords,
    data: dataSnapshot,
    ...(clientPreferences ? { clientPreferences } : {}),
  };
}

function envelopeToMetadata(envelope: BackupEnvelope, sizeBytes: number, checksumVerified?: boolean): BackupMetadata {
  return {
    id: envelope.backupId,
    filename: `${envelope.backupId}.json`,
    label: envelope.label || 'Website Backup',
    type: envelope.type || 'manual',
    version: envelope.version || '2.0',
    createdAt: envelope.createdAt,
    createdBy: envelope.createdBy || 'admin',
    checksum: envelope.checksum,
    checksumVerified,
    sizeBytes,
    totalRecords: envelope.totalRecords,
    counts: envelope.counts,
    hasClientPreferences: Boolean(envelope.clientPreferences && Object.keys(envelope.clientPreferences).length > 0),
  };
}

function enforceBackupRetention(): void {
  const all = listBackups();
  if (all.length <= MAX_BACKUP_RETENTION) return;
  // Delete oldest backups beyond retention cap
  const toRemove = all.slice(MAX_BACKUP_RETENTION);
  for (const item of toRemove) {
    const filePath = resolveBackupFilePath(item.id);
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Ignore cleanup failure
      }
    }
  }
}

export function createBackup(options?: {
  label?: string;
  type?: BackupType;
  createdBy?: string;
  clientPreferences?: unknown;
}): BackupMetadata {
  ensureBackupDir();
  const envelope = buildLiveBackupEnvelope(options);
  const filePath = resolveBackupFilePath(envelope.backupId);
  if (!filePath) {
    throw new Error('Failed to generate safe backup path.');
  }
  const serialized = JSON.stringify(envelope, null, 2);
  const tempPath = `${filePath}.tmp.${Date.now()}`;
  fs.writeFileSync(tempPath, serialized, { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tempPath, filePath);
  const stat = fs.statSync(filePath);
  enforceBackupRetention();
  return envelopeToMetadata(envelope, stat.size, true);
}

export function listBackups(): BackupMetadata[] {
  ensureBackupDir();
  const files = fs.readdirSync(BACKUP_DIR).filter((name) => name.endsWith('.json') && SAFE_BACKUP_ID_REGEX.test(name.replace(/\.json$/i, '')));
  const results: BackupMetadata[] = [];

  for (const filename of files) {
    const filePath = resolveBackupFilePath(filename);
    if (!filePath) continue;
    try {
      const stat = fs.statSync(filePath);
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as BackupEnvelope;
      if (!parsed || parsed.format !== 'shaheen-al-zaitoon-full-backup' || !parsed.data) continue;
      const computedChecksum = computeDataChecksum(parsed.data);
      const checksumVerified = Boolean(parsed.checksum && parsed.checksum === computedChecksum);
      results.push(envelopeToMetadata(parsed, stat.size, checksumVerified));
    } catch {
      // Skip unreadable or corrupted files safely
    }
  }

  return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getBackupById(backupId: string): { envelope: BackupEnvelope; meta: BackupMetadata } | null {
  const filePath = resolveBackupFilePath(backupId);
  if (!filePath || !fs.existsSync(filePath)) return null;
  try {
    const stat = fs.statSync(filePath);
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as BackupEnvelope;
    if (!parsed || parsed.format !== 'shaheen-al-zaitoon-full-backup' || !parsed.data) return null;
    const computed = computeDataChecksum(parsed.data);
    const verified = Boolean(parsed.checksum && parsed.checksum === computed);
    return { envelope: parsed, meta: envelopeToMetadata(parsed, stat.size, verified) };
  } catch {
    return null;
  }
}

export function deleteBackup(backupId: string): boolean {
  const filePath = resolveBackupFilePath(backupId);
  if (!filePath || !fs.existsSync(filePath)) return false;
  try {
    fs.unlinkSync(filePath);
    return true;
  } catch {
    return false;
  }
}

export function saveUploadedBackup(
  payload: unknown,
  options?: { label?: string; createdBy?: string }
): { meta?: BackupMetadata; error?: string } {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Invalid backup file: expected a JSON object.' };
  }
  const obj = payload as Record<string, unknown>;
  const isEnvelope = obj.format === 'shaheen-al-zaitoon-full-backup' && obj.data && typeof obj.data === 'object';
  const rawData = isEnvelope ? obj.data : obj;
  const normalized = normalizeAcademyPayload(rawData);
  if (!normalized) {
    return { error: 'Invalid backup structure: no recognized academy data modules found.' };
  }

  if (isEnvelope && typeof obj.checksum === 'string' && obj.checksum.trim()) {
    const rawChecksum = computeDataChecksum(stripDangerousKeys(obj.data) as AcademyDataPayload);
    if (rawChecksum !== obj.checksum.trim()) {
      return { error: 'Backup integrity check failed: checksum mismatch. File may be corrupted or modified.' };
    }
  }

  ensureBackupDir();
  const { counts, totalRecords } = computeCounts(normalized);
  const checksum = computeDataChecksum(normalized);
  const backupId = generateBackupId();
  const clientPreferences = isEnvelope ? sanitizeClientPreferences(obj.clientPreferences) : undefined;
  const envelope: BackupEnvelope = {
    format: 'shaheen-al-zaitoon-full-backup',
    version: '2.0',
    backupId,
    label: (options?.label || (isEnvelope && typeof obj.label === 'string' ? obj.label : '') || 'Uploaded Backup').trim().slice(0, 120),
    type: 'uploaded',
    createdAt: new Date().toISOString(),
    createdBy: (options?.createdBy || 'admin').slice(0, 120),
    checksum,
    counts,
    totalRecords,
    data: normalized,
    ...(clientPreferences ? { clientPreferences } : {}),
  };

  const filePath = resolveBackupFilePath(backupId);
  if (!filePath) return { error: 'Failed to store uploaded backup.' };
  const serialized = JSON.stringify(envelope, null, 2);
  const tempPath = `${filePath}.tmp.${Date.now()}`;
  fs.writeFileSync(tempPath, serialized, { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tempPath, filePath);
  const stat = fs.statSync(filePath);
  enforceBackupRetention();
  return { meta: envelopeToMetadata(envelope, stat.size, true) };
}

export function restoreBackupById(
  backupId: string,
  createdBy = 'admin'
): {
  success: boolean;
  error?: string;
  restored?: BackupMetadata;
  safetyBackup?: BackupMetadata;
  data?: AcademyDataPayload;
  clientPreferences?: BackupClientPreferences;
} {
  const found = getBackupById(backupId);
  if (!found) {
    return { success: false, error: 'Backup snapshot not found.' };
  }
  if (!found.meta.checksumVerified) {
    return { success: false, error: 'Backup checksum verification failed. Restore aborted for safety.' };
  }

  const normalized = normalizeAcademyPayload(found.envelope.data);
  if (!normalized) {
    return { success: false, error: 'Backup data schema is invalid. Restore aborted.' };
  }

  const safetyBackup = createBackup({
    label: `Safety backup before restoring ${found.meta.label}`,
    type: 'pre-restore',
    createdBy,
  });

  const saved = saveDatabase(normalized);
  if (!saved) {
    return { success: false, error: 'Failed to write restored database to disk.' };
  }

  return {
    success: true,
    restored: found.meta,
    safetyBackup,
    data: normalized,
    clientPreferences: found.envelope.clientPreferences,
  };
}

export function restoreBackupFromPayload(
  payload: unknown,
  options?: { label?: string; createdBy?: string }
): {
  success: boolean;
  error?: string;
  restored?: BackupMetadata;
  safetyBackup?: BackupMetadata;
  data?: AcademyDataPayload;
  clientPreferences?: BackupClientPreferences;
} {
  const savedUpload = saveUploadedBackup(payload, options);
  if (savedUpload.error || !savedUpload.meta) {
    return { success: false, error: savedUpload.error || 'Could not validate uploaded backup.' };
  }
  return restoreBackupById(savedUpload.meta.id, options?.createdBy || 'admin');
}

export function getBackupStats(): BackupStats {
  const backups = listBackups();
  const totalSizeBytes = backups.reduce((sum, b) => sum + b.sizeBytes, 0);
  const latestBackupAt = backups.length > 0 ? backups[0].createdAt : null;
  const latestAuto = backups.find((b) => b.type === 'auto');
  const currentDb = getDatabase();
  const { counts: currentCounts, totalRecords: currentTotalRecords } = computeCounts(currentDb);

  return {
    totalBackups: backups.length,
    totalSizeBytes,
    latestBackupAt,
    latestAutoBackupAt: latestAuto ? latestAuto.createdAt : null,
    maxRetentionCount: MAX_BACKUP_RETENTION,
    autoBackupIntervalHours: AUTO_BACKUP_INTERVAL_HOURS,
    currentCounts,
    currentTotalRecords,
  };
}

export function maybeRunAutoBackup(): BackupMetadata | null {
  try {
    const backups = listBackups();
    const latestAuto = backups.find((b) => b.type === 'auto');
    if (latestAuto) {
      const elapsedMs = Date.now() - new Date(latestAuto.createdAt).getTime();
      if (elapsedMs < AUTO_BACKUP_INTERVAL_HOURS * 60 * 60 * 1000) {
        return null;
      }
    }
    return createBackup({
      label: `Automatic Daily Backup (${new Date().toISOString().split('T')[0]})`,
      type: 'auto',
      createdBy: 'system-scheduler',
    });
  } catch (error) {
    console.error('Auto-backup error:', error);
    return null;
  }
}

