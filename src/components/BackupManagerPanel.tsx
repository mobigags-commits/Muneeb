import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle,
  Clock,
  Database,
  Download,
  FileJson,
  HardDrive,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  AlertTriangle,
  Layers,
  FileSpreadsheet,
  Save,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import {
  BackupClientPreferences,
  BackupCounts,
  BackupEnvelope,
  BackupMetadata,
  BackupStats,
} from '../types';
import {
  createCloudBackup,
  deleteCloudBackup,
  downloadCloudBackupFile,
  downloadLiveFullBackupFile,
  fetchBackups,
  importCloudBackup,
  restoreCloudBackup,
} from '../utils/apiClient';
import { ConfirmDialog, ToastMessage } from './ToastConfirm';

interface BackupManagerPanelProps {
  showToast: (text: string, type?: ToastMessage['type']) => void;
  exportCSV: (filename: string, rows: Record<string, unknown>[]) => void;
}

const MODULE_LABELS: { key: keyof BackupCounts; label: string; urdu: string }[] = [
  { key: 'courses', label: 'Courses & Syllabus', urdu: 'کورسز اور نصاب' },
  { key: 'teachers', label: 'Teachers & Faculty', urdu: 'اساتذہ کرام' },
  { key: 'branches', label: 'Branches & Centers', urdu: 'برانچز' },
  { key: 'students', label: 'Admissions & Students', urdu: 'طلبہ و داخلے' },
  { key: 'payments', label: 'Fee Payments & Receipts', urdu: 'فیس اور رسیدیں' },
  { key: 'walletTransactions', label: 'Wallet Transactions', urdu: 'والیٹ ٹرانزیکشنز' },
  { key: 'applications', label: 'Teacher Applications', urdu: 'ملازمت درخواستیں' },
  { key: 'contactMessages', label: 'Contact Inquiries', urdu: 'رابطہ پیغامات' },
  { key: 'donations', label: 'Donations & Sponsorships', urdu: 'عطیات' },
  { key: 'subscribers', label: 'Newsletter Subscribers', urdu: 'سبسکرائبرز' },
  { key: 'ztProducts', label: 'Zaitoon Traders Store', urdu: 'زیتون ٹریڈرز اسٹور' },
  { key: 'matrimonialProfiles', label: 'Nikah Bureau Profiles', urdu: 'نکاح بیورو' },
  { key: 'adCampaigns', label: 'Ad Campaigns', urdu: 'اشتہاری مہمات' },
  { key: 'referrals', label: 'Referral Records', urdu: 'ریفرلز' },
  { key: 'affiliatePartners', label: 'Affiliate Partners', urdu: 'ایفیلی ایٹ پارٹنرز' },
  { key: 'socialAccounts', label: 'Social Accounts', urdu: 'سوشل اکاؤنٹس' },
  { key: 'announcements', label: 'Announcements', urdu: 'اعلانات' },
  { key: 'blogPosts', label: 'Blog & Articles', urdu: 'بلاگ اور مضامین' },
  { key: 'certificates', label: 'Certificates', urdu: 'سرٹیفکیٹس' },
];

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function collectClientPreferences(language: 'en' | 'ur' | 'ar', theme: 'dark' | 'light'): BackupClientPreferences {
  const prefs: BackupClientPreferences = {
    theme,
    language,
  };
  if (typeof window === 'undefined') return prefs;
  try {
    prefs.cookieConsent = window.localStorage.getItem('shaheen_cookie_consent');
    prefs.appFeePaid = window.localStorage.getItem('sz_app_fee_paid') === 'true';
    const rawPlan = window.localStorage.getItem('sza_custom_course_plan_v1');
    if (rawPlan) {
      const parsed = JSON.parse(rawPlan);
      if (parsed && Array.isArray(parsed.courseIds)) {
        prefs.customCoursePlan = {
          courseIds: parsed.courseIds.filter((id: unknown): id is string => typeof id === 'string'),
          preferredShift: typeof parsed.preferredShift === 'string' ? parsed.preferredShift : '',
          customNotes: typeof parsed.customNotes === 'string' ? parsed.customNotes : '',
        };
      }
    }
    const rawSecurity = window.localStorage.getItem('sza_security_prefs_v1');
    if (rawSecurity) {
      const parsed = JSON.parse(rawSecurity);
      if (parsed && typeof parsed === 'object') {
        prefs.securityPrefs = {
          twoFactorEnabled: Boolean(parsed.twoFactorEnabled),
          localLockConfigured: Boolean(parsed.localLockConfigured),
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
        };
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return prefs;
}

function applyRestoredClientPreferences(
  prefs: BackupClientPreferences | undefined,
  setLanguage: (lang: 'en' | 'ur' | 'ar') => void,
  theme: 'dark' | 'light',
  toggleTheme: () => void
): boolean {
  if (!prefs || typeof window === 'undefined') return false;
  let applied = false;
  try {
    if (prefs.language === 'en' || prefs.language === 'ur' || prefs.language === 'ar') {
      setLanguage(prefs.language);
      applied = true;
    }
    if ((prefs.theme === 'dark' || prefs.theme === 'light') && prefs.theme !== theme) {
      toggleTheme();
      applied = true;
    }
    if (typeof prefs.cookieConsent === 'string') {
      window.localStorage.setItem('shaheen_cookie_consent', prefs.cookieConsent);
      applied = true;
    }
    if (typeof prefs.appFeePaid === 'boolean') {
      window.localStorage.setItem('sz_app_fee_paid', String(prefs.appFeePaid));
      applied = true;
    }
    if (prefs.customCoursePlan) {
      window.localStorage.setItem('sza_custom_course_plan_v1', JSON.stringify(prefs.customCoursePlan));
      applied = true;
    }
    if (prefs.securityPrefs) {
      window.localStorage.setItem('sza_security_prefs_v1', JSON.stringify(prefs.securityPrefs));
      applied = true;
    }
  } catch {
    // Ignore storage errors
  }
  return applied;
}

function getTypeBadgeStyle(type: BackupMetadata['type']): string {
  switch (type) {
    case 'auto':
      return 'bg-sky-900/70 border-sky-400/40 text-sky-200';
    case 'pre-restore':
      return 'bg-amber-900/70 border-amber-400/40 text-amber-200';
    case 'pre-reset':
      return 'bg-orange-900/70 border-orange-400/40 text-orange-200';
    case 'uploaded':
      return 'bg-purple-900/70 border-purple-400/40 text-purple-200';
    default:
      return 'bg-emerald-900/70 border-emerald-400/40 text-emerald-200';
  }
}

export const BackupManagerPanel: React.FC<BackupManagerPanelProps> = ({ showToast, exportCSV }) => {
  const {
    language,
    setLanguage,
    theme,
    toggleTheme,
    refreshFromCloud,
    courses,
    teachers,
    branches,
    students,
    payments,
    walletTransactions,
    applications,
    contactMessages,
    donations,
    subscribers,
    ztProducts,
    matrimonialProfiles,
    adCampaigns,
    referrals,
    affiliatePartners,
    socialAccounts,
    announcements,
    blogPosts,
    certificates,
  } = useAcademy();

  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [stats, setStats] = useState<BackupStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [backupLabel, setBackupLabel] = useState('');
  const [includeBrowserPrefs, setIncludeBrowserPrefs] = useState(true);
  const [applyBrowserPrefsOnRestore, setApplyBrowserPrefsOnRestore] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUpload, setPendingUpload] = useState<{
    filename: string;
    payload: Record<string, unknown>;
    label: string;
    totalRecords: number;
    createdAt?: string;
    hasChecksum: boolean;
    hasClientPrefs: boolean;
  } | null>(null);

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const loadBackups = useCallback(async () => {
    setIsLoading(true);
    const res = await fetchBackups();
    if (res.success) {
      setBackups(res.backups);
      setStats(res.stats);
    } else if (res.error) {
      showToast(res.error, 'error');
    }
    setIsLoading(false);
  }, [showToast]);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    const prefs = includeBrowserPrefs ? collectClientPreferences(language, theme) : undefined;
    const res = await createCloudBackup(backupLabel.trim() || undefined, prefs);
    setIsCreating(false);
    if (res.success && res.backup) {
      setBackupLabel('');
      showToast(`Full backup created: ${res.backup.label} (${res.backup.totalRecords} records).`, 'success');
      await loadBackups();
    } else {
      showToast(res.error || 'Failed to create backup.', 'error');
    }
  };

  const handleDownloadLive = async () => {
    setIsExporting(true);
    const prefs = includeBrowserPrefs ? collectClientPreferences(language, theme) : undefined;
    const res = await downloadLiveFullBackupFile(backupLabel.trim() || undefined, prefs);
    setIsExporting(false);
    if (res.success) {
      showToast(`Downloaded complete backup file (${res.filename}).`, 'success');
    } else {
      showToast(res.error || 'Failed to export backup.', 'error');
    }
  };

  const handleDownloadAllCSV = () => {
    const datasets: { name: string; rows: unknown[] }[] = [
      { name: 'courses', rows: courses },
      { name: 'teachers', rows: teachers },
      { name: 'branches', rows: branches },
      { name: 'students', rows: students },
      { name: 'payments', rows: payments },
      { name: 'wallet-transactions', rows: walletTransactions },
      { name: 'applications', rows: applications },
      { name: 'contact-messages', rows: contactMessages },
      { name: 'donations', rows: donations },
      { name: 'subscribers', rows: subscribers },
      { name: 'zt-products', rows: ztProducts },
      { name: 'matrimonial', rows: matrimonialProfiles },
      { name: 'ad-campaigns', rows: adCampaigns },
      { name: 'referrals', rows: referrals },
      { name: 'affiliates', rows: affiliatePartners },
      { name: 'social-accounts', rows: socialAccounts },
      { name: 'announcements', rows: announcements },
      { name: 'blog-posts', rows: blogPosts },
      { name: 'certificates', rows: certificates },
    ];
    let exportedCount = 0;
    for (const ds of datasets) {
      if (ds.rows.length > 0) {
        exportCSV(`shaheen-backup-${ds.name}`, ds.rows as Record<string, unknown>[]);
        exportedCount++;
      }
    }
    showToast(`Exported ${exportedCount} module CSV file(s) from live website data.`, 'success');
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) {
      showToast('Please select a valid .json backup file.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 9 * 1024 * 1024) {
      showToast('Backup file exceeds 9 MB limit.', 'error');
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('JSON must be an object.');
      }
      const isEnvelope = parsed.format === 'shaheen-al-zaitoon-full-backup' && parsed.data && typeof parsed.data === 'object';
      const dataObj = (isEnvelope ? parsed.data : parsed) as Record<string, unknown>;
      const countKeys: (keyof BackupCounts)[] = MODULE_LABELS.map((m) => m.key);
      let totalRecords = 0;
      for (const k of countKeys) {
        if (Array.isArray(dataObj[k])) {
          totalRecords += (dataObj[k] as unknown[]).length;
        }
      }
      if (totalRecords === 0 && !dataObj.siteSettings) {
        throw new Error('No recognized academy modules found inside this file.');
      }
      setPendingUpload({
        filename: file.name,
        payload: parsed,
        label:
          isEnvelope && typeof parsed.label === 'string' && parsed.label.trim()
            ? parsed.label.trim()
            : file.name.replace(/\.json$/i, ''),
        totalRecords,
        createdAt: isEnvelope && typeof parsed.createdAt === 'string' ? parsed.createdAt : undefined,
        hasChecksum: Boolean(isEnvelope && typeof parsed.checksum === 'string' && parsed.checksum.trim()),
        hasClientPrefs: Boolean(
          isEnvelope && (parsed as unknown as BackupEnvelope).clientPreferences
        ),
      });
    } catch (err: unknown) {
      showToast(err instanceof Error ? `Invalid JSON backup: ${err.message}` : 'Invalid JSON backup file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveUploadedOnly = async () => {
    if (!pendingUpload) return;
    setIsImporting(true);
    const res = await importCloudBackup(pendingUpload.payload, 'save', pendingUpload.label);
    setIsImporting(false);
    if (res.success && res.backup) {
      setPendingUpload(null);
      showToast(`Uploaded backup "${res.backup.label}" verified & saved to server.`, 'success');
      await loadBackups();
    } else {
      showToast(res.error || 'Could not save uploaded backup.', 'error');
    }
  };

  const handleRestoreUploaded = () => {
    if (!pendingUpload) return;
    const upload = pendingUpload;
    setConfirmAction({
      title: 'Restore Full Website From Uploaded File',
      message: `Restore all modules (${upload.totalRecords} records) from "${upload.filename}"? A safety backup of your current live website will be created automatically before restoring.`,
      confirmLabel: 'Restore Website',
      onConfirm: async () => {
        setIsImporting(true);
        const res = await importCloudBackup(upload.payload, 'restore', upload.label);
        setIsImporting(false);
        if (res.success) {
          setPendingUpload(null);
          if (applyBrowserPrefsOnRestore && res.clientPreferences) {
            applyRestoredClientPreferences(res.clientPreferences, setLanguage, theme, toggleTheme);
          }
          await refreshFromCloud();
          await loadBackups();
          showToast(
            `Website restored from "${upload.label}". Safety backup saved: ${res.safetyBackup?.id || 'created'}.`,
            'success'
          );
        } else {
          showToast(res.error || 'Failed to restore uploaded backup.', 'error');
        }
      },
    });
  };

  const handleRestoreServerBackup = (meta: BackupMetadata) => {
    setConfirmAction({
      title: 'Restore Website Snapshot',
      message: `Restore all website modules (${meta.totalRecords} records) from "${meta.label}" (${formatDateTime(
        meta.createdAt
      )})? An automatic safety backup of your current live data will be saved first.`,
      confirmLabel: 'Restore Now',
      onConfirm: async () => {
        setBusyId(meta.id);
        const res = await restoreCloudBackup(meta.id);
        setBusyId(null);
        if (res.success) {
          if (applyBrowserPrefsOnRestore && res.clientPreferences) {
            applyRestoredClientPreferences(res.clientPreferences, setLanguage, theme, toggleTheme);
          }
          await refreshFromCloud();
          await loadBackups();
          showToast(
            `Restored "${meta.label}" successfully. Pre-restore safety backup: ${res.safetyBackup?.id || 'saved'}.`,
            'success'
          );
        } else {
          showToast(res.error || 'Restore failed.', 'error');
        }
      },
    });
  };

  const handleDeleteServerBackup = (meta: BackupMetadata) => {
    setConfirmAction({
      title: 'Delete Backup Snapshot',
      message: `Permanently delete backup "${meta.label}" (${meta.filename}) from server storage? This action cannot be undone.`,
      confirmLabel: 'Delete Backup',
      onConfirm: async () => {
        setBusyId(meta.id);
        const res = await deleteCloudBackup(meta.id);
        setBusyId(null);
        if (res.success) {
          showToast(`Deleted backup "${meta.label}".`, 'success');
          await loadBackups();
        } else {
          showToast(res.error || 'Could not delete backup.', 'error');
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-red-900 via-emerald-950/70 to-red-900 border-2 border-emerald-500/40 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-500/20 pb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-amber-200 flex items-center gap-2.5">
              <Archive className="w-6 h-6 text-emerald-400" />
              <span>Complete Website Backup &amp; Restore System (مکمل بیک اپ سسٹم)</span>
            </h2>
            <p className="text-xs text-red-200 mt-1">
              Full snapshot protection covering all 20 website modules, settings, courses, students, payments, store, nikah bureau, ads &amp; preferences — verified with SHA-256 checksums.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadBackups}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-red-950 hover:bg-red-800 border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadAllCSV}
              className="px-3.5 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export All CSVs</span>
            </button>
          </div>
        </div>

        {/* Backup Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-red-950/80 border border-emerald-500/30 rounded-2xl p-4 space-y-1">
            <div className="text-emerald-300 font-bold flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5" />
              <span>Saved Snapshots</span>
            </div>
            <div className="text-2xl font-serif font-black text-white">
              {stats?.totalBackups ?? backups.length}
              <span className="text-xs font-sans text-red-300 font-normal ml-1.5">
                / {stats?.maxRetentionCount ?? 30} max
              </span>
            </div>
            <div className="text-[11px] text-stone-300">
              Total size: {formatBytes(stats?.totalSizeBytes ?? 0)}
            </div>
          </div>

          <div className="bg-red-950/80 border border-amber-500/30 rounded-2xl p-4 space-y-1">
            <div className="text-amber-300 font-bold flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              <span>Live Records Covered</span>
            </div>
            <div className="text-2xl font-serif font-black text-amber-200">
              {stats?.currentTotalRecords ?? 0}
            </div>
            <div className="text-[11px] text-stone-300">Across 20 website modules + CMS</div>
          </div>

          <div className="bg-red-950/80 border border-sky-500/30 rounded-2xl p-4 space-y-1">
            <div className="text-sky-300 font-bold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Auto Daily Backup</span>
            </div>
            <div className="text-sm font-bold text-white pt-1">
              {stats?.latestAutoBackupAt ? formatDateTime(stats.latestAutoBackupAt) : 'Active (Every 24h)'}
            </div>
            <div className="text-[11px] text-emerald-300">Runs automatically on server</div>
          </div>

          <div className="bg-red-950/80 border border-emerald-500/30 rounded-2xl p-4 space-y-1">
            <div className="text-emerald-300 font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Last Full Backup</span>
            </div>
            <div className="text-sm font-bold text-white pt-1">
              {stats?.latestBackupAt ? formatDateTime(stats.latestBackupAt) : 'None yet'}
            </div>
            <div className="text-[11px] text-amber-200">Pre-restore safety enabled</div>
          </div>
        </div>

        {/* Create / Download / Preferences Bar */}
        <form
          onSubmit={handleCreateBackup}
          className="bg-red-950/90 border border-amber-500/30 rounded-2xl p-4 space-y-3"
        >
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              maxLength={120}
              placeholder="Backup Label (optional, e.g. Before Monthly Fee Update)"
              value={backupLabel}
              onChange={(e) => setBackupLabel(e.target.value)}
              className="flex-1 bg-red-900 border border-red-700 text-white placeholder-red-300/70 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={isCreating}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-red-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{isCreating ? 'Creating Backup...' : 'Create Full Server Backup'}</span>
            </button>
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadLive}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Preparing...' : 'Download Full JSON Backup'}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-red-200 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBrowserPrefs}
                onChange={(e) => setIncludeBrowserPrefs(e.target.checked)}
                className="rounded border-red-700 bg-red-900 text-emerald-500"
              />
              <span>Include browser preferences (theme, language, custom course plan, cookie &amp; security UI prefs)</span>
            </label>
            <span className="text-emerald-300 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Passwords, tokens &amp; API secrets are never included
            </span>
          </div>
        </form>
      </div>

      {/* Upload & Restore From Local .json File */}
      <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-3">
          <div>
            <h3 className="text-lg font-serif font-bold text-amber-200 flex items-center gap-2">
              <Upload className="w-5 h-5 text-amber-400" />
              <span>Import &amp; Restore Backup File (.json)</span>
            </h3>
            <p className="text-xs text-red-200">
              Upload any previously downloaded Shaheen Al Zaitoon backup file. Integrity &amp; schema are verified before saving or restoring.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-red-950 font-bold text-xs flex items-center gap-1.5 shadow"
            >
              <FileJson className="w-4 h-4" />
              <span>Choose Backup JSON File</span>
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-amber-200 cursor-pointer">
          <input
            type="checkbox"
            checked={applyBrowserPrefsOnRestore}
            onChange={(e) => setApplyBrowserPrefsOnRestore(e.target.checked)}
            className="rounded border-red-700 bg-red-900 text-emerald-500"
          />
          <span>Also restore browser preferences (theme, language, custom course plan) when present in backup</span>
        </label>

        {pendingUpload && (
          <div className="bg-red-950 border-2 border-amber-400/60 rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold text-amber-200 text-sm">{pendingUpload.filename}</div>
                <div className="text-red-200">
                  Label: <strong className="text-white">{pendingUpload.label}</strong> • Records:{' '}
                  <strong className="text-emerald-300">{pendingUpload.totalRecords}</strong>
                  {pendingUpload.createdAt && ` • Created: ${formatDateTime(pendingUpload.createdAt)}`}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                      pendingUpload.hasChecksum
                        ? 'bg-emerald-900/60 border-emerald-500/40 text-emerald-300'
                        : 'bg-amber-900/60 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    {pendingUpload.hasChecksum ? 'SHA-256 Checksum Present' : 'Legacy / Raw JSON Format'}
                  </span>
                  {pendingUpload.hasClientPrefs && (
                    <span className="px-2 py-0.5 rounded-full border bg-sky-900/60 border-sky-500/40 text-sky-200 text-[10px] font-bold">
                      Includes Browser Preferences
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingUpload(null)}
                className="text-red-300 hover:text-white font-bold px-2 py-1"
              >
                Cancel
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-red-800">
              <button
                type="button"
                disabled={isImporting}
                onClick={handleSaveUploadedOnly}
                className="px-4 py-2 rounded-xl bg-red-900 hover:bg-red-800 border border-amber-500/40 text-amber-200 font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Verify &amp; Save as Snapshot</span>
              </button>
              <button
                type="button"
                disabled={isImporting}
                onClick={handleRestoreUploaded}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isImporting ? 'Processing...' : 'Restore Full Website Now'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Module Coverage Grid */}
      <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-red-800 pb-3">
          <div>
            <h3 className="text-lg font-serif font-bold text-amber-200 flex items-center gap-2">
              <Layers className="w-5 h-5 text-emerald-400" />
              <span>All Protected Website Modules &amp; Options</span>
            </h3>
            <p className="text-xs text-red-200">
              Every single database collection and site setting listed below is included inside each full backup snapshot.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div className="bg-red-950/80 border border-emerald-500/30 rounded-xl p-3 flex items-center justify-between">
            <div>
              <div className="font-bold text-white">Site Settings &amp; CMS</div>
              <div className="text-[10px] text-amber-200/80">ویب سائٹ سیٹنگز</div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-900/70 text-emerald-300 font-bold text-[10px] flex items-center gap-1">
              <CheckCircle className="w-3 h-3" />
              Included
            </span>
          </div>
          {MODULE_LABELS.map((mod) => (
            <div
              key={mod.key}
              className="bg-red-950/80 border border-red-800 rounded-xl p-3 flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-white">{mod.label}</div>
                <div className="text-[10px] text-amber-200/80">{mod.urdu}</div>
              </div>
              <span className="font-mono font-bold text-amber-300 bg-red-900 px-2.5 py-1 rounded-lg">
                {stats?.currentCounts?.[mod.key] ?? 0}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Server Backup History Table */}
      <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-red-800 pb-3">
          <div>
            <h3 className="text-lg font-serif font-bold text-amber-200 flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-amber-400" />
              <span>Server Backup History ({backups.length})</span>
            </h3>
            <p className="text-xs text-red-200">
              Automatic daily backups, manual snapshots, pre-reset backups &amp; pre-restore safety copies.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="py-10 text-center text-sm text-amber-200">Loading backup snapshots...</div>
        ) : backups.length === 0 ? (
          <div className="py-10 text-center bg-red-950/60 rounded-2xl border border-dashed border-amber-500/30 text-sm text-amber-200 space-y-2">
            <p>No server snapshots found yet.</p>
            <p className="text-xs text-red-200">Click &quot;Create Full Server Backup&quot; above to take your first complete snapshot.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                <tr>
                  <th className="p-3">Snapshot Label</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Date &amp; Time</th>
                  <th className="p-3">Records</th>
                  <th className="p-3">Size</th>
                  <th className="p-3">Integrity</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-800/80">
                {backups.map((b) => {
                  const isBusy = busyId === b.id;
                  return (
                    <tr key={b.id} className="hover:bg-red-900/80">
                      <td className="p-3">
                        <div className="font-bold text-white">{b.label}</div>
                        <div className="text-[10px] font-mono text-red-300/90 mt-0.5">{b.id}</div>
                        <div className="text-[10px] text-amber-200/80">
                          By: {b.createdBy}
                          {b.hasClientPreferences ? ' • Includes browser prefs' : ''}
                        </div>
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${getTypeBadgeStyle(
                            b.type
                          )}`}
                        >
                          {b.type}
                        </span>
                      </td>
                      <td className="p-3 text-red-100 whitespace-nowrap">{formatDateTime(b.createdAt)}</td>
                      <td className="p-3 font-mono text-amber-300 font-bold">{b.totalRecords}</td>
                      <td className="p-3 font-mono text-stone-200">{formatBytes(b.sizeBytes)}</td>
                      <td className="p-3">
                        {b.checksumVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-900/70 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
                            <ShieldCheck className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-900/70 border border-rose-500/40 text-rose-200 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            Checksum Error
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setBusyId(b.id);
                              const res = await downloadCloudBackupFile(b.id);
                              setBusyId(null);
                              showToast(
                                res.success ? `Downloaded ${res.filename}.` : res.error || 'Download failed.',
                                res.success ? 'success' : 'error'
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-red-950 hover:bg-red-800 border border-red-700 text-amber-200 font-bold flex items-center gap-1 disabled:opacity-40"
                            title="Download JSON backup"
                          >
                            <Download className="w-3 h-3" />
                            <span>JSON</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || !b.checksumVerified}
                            onClick={() => handleRestoreServerBackup(b)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1 disabled:opacity-40"
                            title="Restore full website from this snapshot"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteServerBackup(b)}
                            className="p-1.5 rounded-lg bg-red-800 hover:bg-red-700 text-red-200 disabled:opacity-40"
                            title="Delete backup snapshot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={confirmAction?.title || 'Confirm Action'}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        onConfirm={async () => {
          const action = confirmAction;
          setConfirmAction(null);
          if (action) {
            await action.onConfirm();
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
