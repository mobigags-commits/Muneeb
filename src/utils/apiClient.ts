import {
  AcademyDataPayload,
  AdCampaign,
  AffiliatePartner,
  Branch,
  ContactMessage,
  Course,
  DonationRecord,
  MatrimonialProfile,
  NewsletterSubscriber,
  PaymentReceipt,
  ReferralRecord,
  SiteSettings,
  SocialAccount,
  StudentRecord,
  TeacherApplication,
  ZTProduct,
  WalletTransaction,
  AdminSession,
  BackupClientPreferences,
  BackupMetadata,
  BackupStats,
} from '../types';

const API_BASE = '/api';

export function getStoredAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem('sza_admin_session_v1');
    if (!raw) return null;
    const parsed: AdminSession = JSON.parse(raw);
    if (parsed?.token && new Date(parsed.expiresAt).getTime() > Date.now()) {
      return parsed.token;
    }
  } catch {
    // Ignore storage parse failure
  }
  return null;
}

async function safeFetch<T>(
  endpoint: string,
  options?: RequestInit,
  includeAdminAuth = false
): Promise<T | null> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options?.headers as Record<string, string> | undefined),
    };

    if (includeAdminAuth) {
      const token = getStoredAdminToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      console.warn(`[Cloud DB API] Request to ${endpoint} returned HTTP ${res.status}`);
      return null;
    }

    const json = await res.json();
    return json as T;
  } catch (err) {
    console.warn(`[Cloud DB API] Network exception calling ${endpoint}:`, err);
    return null;
  }
}

export async function fetchCloudData(): Promise<AcademyDataPayload | null> {
  const result = await safeFetch<{ success: boolean; data: AcademyDataPayload }>('/data');
  if (result && result.success && result.data) {
    return result.data;
  }
  return null;
}

export async function saveCloudSettings(settings: Partial<SiteSettings>): Promise<SiteSettings | null> {
  const res = await safeFetch<{ success: boolean; settings: SiteSettings }>(
    '/settings',
    {
      method: 'PUT',
      body: JSON.stringify(settings),
    },
    true
  );
  return res?.success ? res.settings : null;
}

export async function saveCloudPayment(payment: PaymentReceipt): Promise<PaymentReceipt | null> {
  const res = await safeFetch<{ success: boolean; payment: PaymentReceipt }>('/payments', {
    method: 'POST',
    body: JSON.stringify(payment),
  });
  return res?.success ? res.payment : null;
}

export async function updateCloudPaymentStatus(
  id: string,
  status: 'Approved' | 'Pending Verification' | 'Rejected'
): Promise<PaymentReceipt | null> {
  const res = await safeFetch<{ success: boolean; payment: PaymentReceipt }>(
    `/payments/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status }),
    },
    true
  );
  return res?.success ? res.payment : null;
}

export async function saveCloudStudent(student: StudentRecord): Promise<StudentRecord | null> {
  const res = await safeFetch<{ success: boolean; student: StudentRecord }>('/students', {
    method: 'POST',
    body: JSON.stringify(student),
  });
  return res?.success ? res.student : null;
}

export async function saveCloudCourse(course: Course): Promise<Course | null> {
  const res = await safeFetch<{ success: boolean; course: Course }>(
    '/courses',
    {
      method: 'POST',
      body: JSON.stringify(course),
    },
    true
  );
  return res?.success ? res.course : null;
}

export async function updateCloudCourse(id: string, course: Partial<Course>): Promise<Course | null> {
  const res = await safeFetch<{ success: boolean; course: Course }>(
    `/courses/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(course),
    },
    true
  );
  return res?.success ? res.course : null;
}

export async function deleteCloudCourse(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/courses/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function reorderCloudCourses(orderedIds: string[]): Promise<Course[] | null> {
  const res = await safeFetch<{ success: boolean; courses: Course[] }>(
    '/courses/reorder',
    {
      method: 'PUT',
      body: JSON.stringify({ orderedIds }),
    },
    true
  );
  return res?.success ? res.courses : null;
}

export async function resetCloudCourses(): Promise<Course[] | null> {
  const res = await safeFetch<{ success: boolean; courses: Course[] }>(
    '/courses/reset',
    {
      method: 'POST',
    },
    true
  );
  return res?.success ? res.courses : null;
}

export async function saveCloudBranch(branch: Branch): Promise<Branch | null> {
  const res = await safeFetch<{ success: boolean; branch: Branch }>(
    '/branches',
    {
      method: 'POST',
      body: JSON.stringify(branch),
    },
    true
  );
  return res?.success ? res.branch : null;
}

export async function deleteCloudBranch(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/branches/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function saveCloudTeacherApplication(app: TeacherApplication): Promise<TeacherApplication | null> {
  const res = await safeFetch<{ success: boolean; application: TeacherApplication }>('/careers', {
    method: 'POST',
    body: JSON.stringify(app),
  });
  return res?.success ? res.application : null;
}

export async function updateCloudTeacherApplication(
  id: string,
  status: TeacherApplication['status']
): Promise<TeacherApplication | null> {
  const res = await safeFetch<{ success: boolean; application: TeacherApplication }>(
    `/careers/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status }),
    },
    true
  );
  return res?.success ? res.application : null;
}

export async function saveCloudContactMessage(msg: ContactMessage): Promise<ContactMessage | null> {
  const res = await safeFetch<{ success: boolean; message: ContactMessage }>('/contact', {
    method: 'POST',
    body: JSON.stringify(msg),
  });
  return res?.success ? res.message : null;
}

export async function markCloudContactMessageReplied(id: string): Promise<ContactMessage | null> {
  const res = await safeFetch<{ success: boolean; message: ContactMessage }>(
    `/contact/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status: 'Replied' }),
    },
    true
  );
  return res?.success ? res.message : null;
}

export async function saveCloudDonation(donation: DonationRecord): Promise<DonationRecord | null> {
  const res = await safeFetch<{ success: boolean; donation: DonationRecord }>('/donations', {
    method: 'POST',
    body: JSON.stringify(donation),
  });
  return res?.success ? res.donation : null;
}

export async function saveCloudZTProduct(prod: ZTProduct): Promise<ZTProduct | null> {
  const res = await safeFetch<{ success: boolean; product: ZTProduct }>(
    '/zt-products',
    {
      method: 'POST',
      body: JSON.stringify(prod),
    },
    true
  );
  return res?.success ? res.product : null;
}

export async function updateCloudZTProduct(id: string, prod: Partial<ZTProduct>): Promise<ZTProduct | null> {
  const res = await safeFetch<{ success: boolean; product: ZTProduct }>(
    `/zt-products/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(prod),
    },
    true
  );
  return res?.success ? res.product : null;
}

export async function deleteCloudZTProduct(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/zt-products/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function saveCloudMatrimonialProfile(profile: MatrimonialProfile): Promise<MatrimonialProfile | null> {
  const res = await safeFetch<{ success: boolean; profile: MatrimonialProfile }>('/matrimonial', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
  return res?.success ? res.profile : null;
}

export async function deleteCloudMatrimonialProfile(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/matrimonial/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function saveCloudAdCampaign(ad: AdCampaign): Promise<AdCampaign | null> {
  const res = await safeFetch<{ success: boolean; ad: AdCampaign }>(
    '/ads',
    {
      method: 'POST',
      body: JSON.stringify(ad),
    },
    true
  );
  return res?.success ? res.ad : null;
}

export async function updateCloudAdCampaign(id: string, ad: Partial<AdCampaign>): Promise<AdCampaign | null> {
  const res = await safeFetch<{ success: boolean; ad: AdCampaign }>(
    `/ads/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(ad),
    },
    true
  );
  return res?.success ? res.ad : null;
}

export async function deleteCloudAdCampaign(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/ads/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function recordCloudAdMetric(id: string, metric: 'click' | 'impression' | 'lead'): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(`/ads/${encodeURIComponent(id)}/metric`, {
    method: 'POST',
    body: JSON.stringify({ metric }),
  });
  return !!res?.success;
}

export async function saveCloudReferral(ref: ReferralRecord): Promise<ReferralRecord | null> {
  const res = await safeFetch<{ success: boolean; referral: ReferralRecord }>('/referrals', {
    method: 'POST',
    body: JSON.stringify(ref),
  });
  return res?.success ? res.referral : null;
}

export async function saveCloudAffiliate(aff: AffiliatePartner): Promise<AffiliatePartner | null> {
  const res = await safeFetch<{ success: boolean; affiliate: AffiliatePartner }>('/affiliates', {
    method: 'POST',
    body: JSON.stringify(aff),
  });
  return res?.success ? res.affiliate : null;
}

export async function saveCloudSocialAccount(acc: SocialAccount): Promise<SocialAccount | null> {
  const res = await safeFetch<{ success: boolean; account: SocialAccount }>(
    '/social-accounts',
    {
      method: 'POST',
      body: JSON.stringify(acc),
    },
    true
  );
  return res?.success ? res.account : null;
}

export async function updateCloudSocialAccount(id: string, acc: Partial<SocialAccount>): Promise<SocialAccount | null> {
  const res = await safeFetch<{ success: boolean; account: SocialAccount }>(
    `/social-accounts/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(acc),
    },
    true
  );
  return res?.success ? res.account : null;
}

export async function subscribeCloudNewsletter(email: string): Promise<NewsletterSubscriber | null> {
  const res = await safeFetch<{ success: boolean; subscriber: NewsletterSubscriber }>('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  return res?.success ? res.subscriber : null;
}

export async function deleteCloudNewsletter(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/newsletter/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function saveCloudWalletTransaction(tx: WalletTransaction): Promise<WalletTransaction | null> {
  const res = await safeFetch<{ success: boolean; transaction: WalletTransaction }>('/wallet', {
    method: 'POST',
    body: JSON.stringify(tx),
  });
  return res?.success ? res.transaction : null;
}

export async function updateCloudWalletTransactionStatus(
  id: string,
  status: WalletTransaction['status'],
  adminResponse?: string
): Promise<WalletTransaction | null> {
  const res = await safeFetch<{ success: boolean; transaction: WalletTransaction }>(
    `/wallet/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status, adminResponse }),
    },
    true
  );
  return res?.success ? res.transaction : null;
}

export async function deleteCloudWalletTransaction(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/wallet/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function updateCloudStudent(id: string, student: Partial<StudentRecord>): Promise<StudentRecord | null> {
  const res = await safeFetch<{ success: boolean; student: StudentRecord }>(
    `/students/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(student),
    },
    true
  );
  return res?.success ? res.student : null;
}

export async function deleteCloudStudent(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/students/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function deleteCloudPayment(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/payments/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function deleteCloudTeacherApplication(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/careers/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function deleteCloudContactMessage(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/contact/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function updateCloudDonationStatus(
  id: string,
  status: DonationRecord['status']
): Promise<DonationRecord | null> {
  const res = await safeFetch<{ success: boolean; donation: DonationRecord }>(
    `/donations/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status }),
    },
    true
  );
  return res?.success ? res.donation : null;
}

export async function deleteCloudDonation(id: string): Promise<boolean> {
  const res = await safeFetch<{ success: boolean }>(
    `/donations/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
    true
  );
  return !!res?.success;
}

export async function getAdminStatus(): Promise<{ configured: boolean; envManaged: boolean }> {
  const res = await safeFetch<{ success: boolean; configured: boolean; envManaged: boolean }>('/admin/status');
  return {
    configured: res?.configured ?? true,
    envManaged: res?.envManaged ?? false,
  };
}

export async function adminSetup(
  password: string,
  email?: string
): Promise<{ success: boolean; session?: AdminSession; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, email }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      const session: AdminSession = {
        token: json.token,
        adminName: json.admin.adminName,
        email: json.admin.email,
        role: json.admin.role,
        expiresAt: json.admin.expiresAt,
      };
      return { success: true, session };
    }
    return { success: false, error: json.error || 'Setup failed' };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error during setup' };
  }
}

export async function adminLogin(
  passwordOrPin: string,
  email?: string
): Promise<{ success: boolean; session?: AdminSession; error?: string; needsSetup?: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: passwordOrPin, pin: passwordOrPin, email }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      const session: AdminSession = {
        token: json.token,
        adminName: json.admin.adminName,
        email: json.admin.email,
        role: json.admin.role,
        expiresAt: json.admin.expiresAt,
      };
      return { success: true, session };
    }
    return { success: false, error: json.error || 'Authentication failed', needsSetup: Boolean(json.needsSetup) };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error during login' };
  }
}

export async function adminVerifySession(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/admin/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ token }),
    });
    const json = await res.json();
    return !!json.valid;
  } catch {
    return false;
  }
}

// =========================================================================
// COMPLETE WEBSITE BACKUP & RESTORE API CLIENT
// =========================================================================

export async function fetchBackups(): Promise<{
  success: boolean;
  backups: BackupMetadata[];
  stats: BackupStats | null;
  error?: string;
}> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return { success: true, backups: json.backups || [], stats: json.stats || null };
    }
    return { success: false, backups: [], stats: null, error: json.error || 'Could not load backups.' };
  } catch (err: unknown) {
    return {
      success: false,
      backups: [],
      stats: null,
      error: err instanceof Error ? err.message : 'Network error loading backups.',
    };
  }
}

export async function createCloudBackup(
  label?: string,
  clientPreferences?: BackupClientPreferences
): Promise<{ success: boolean; backup?: BackupMetadata; stats?: BackupStats; error?: string }> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ label, clientPreferences }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return { success: true, backup: json.backup, stats: json.stats };
    }
    return { success: false, error: json.error || 'Failed to create backup.' };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error creating backup.' };
  }
}

export async function downloadCloudBackupFile(
  backupId: string
): Promise<{ success: boolean; filename?: string; error?: string }> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups/${encodeURIComponent(backupId)}/download`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      return { success: false, error: `Download failed (HTTP ${res.status})` };
    }
    const blob = await res.blob();
    const filename = `${backupId}.json`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { success: true, filename };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Download failed.' };
  }
}

export async function downloadLiveFullBackupFile(
  label?: string,
  clientPreferences?: BackupClientPreferences
): Promise<{ success: boolean; filename?: string; error?: string }> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups/export-live`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ label, clientPreferences }),
    });
    if (!res.ok) {
      return { success: false, error: `Export failed (HTTP ${res.status})` };
    }
    const contentDisp = res.headers.get('Content-Disposition') || '';
    const match = contentDisp.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : `shaheen-full-backup-${new Date().toISOString().split('T')[0]}.json`;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { success: true, filename };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Export failed.' };
  }
}

export async function restoreCloudBackup(backupId: string): Promise<{
  success: boolean;
  restored?: BackupMetadata;
  safetyBackup?: BackupMetadata;
  data?: AcademyDataPayload;
  clientPreferences?: BackupClientPreferences;
  stats?: BackupStats;
  error?: string;
}> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups/${encodeURIComponent(backupId)}/restore`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return {
        success: true,
        restored: json.restored,
        safetyBackup: json.safetyBackup,
        data: json.data,
        clientPreferences: json.clientPreferences,
        stats: json.stats,
      };
    }
    return { success: false, error: json.error || 'Restore failed.' };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error restoring backup.' };
  }
}

export async function importCloudBackup(
  payload: unknown,
  mode: 'save' | 'restore',
  label?: string
): Promise<{
  success: boolean;
  backup?: BackupMetadata;
  restored?: BackupMetadata;
  safetyBackup?: BackupMetadata;
  data?: AcademyDataPayload;
  clientPreferences?: BackupClientPreferences;
  stats?: BackupStats;
  error?: string;
}> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ payload, mode, label }),
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return {
        success: true,
        backup: json.backup,
        restored: json.restored,
        safetyBackup: json.safetyBackup,
        data: json.data,
        clientPreferences: json.clientPreferences,
        stats: json.stats,
      };
    }
    return { success: false, error: json.error || 'Import failed.' };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error importing backup.' };
  }
}

export async function deleteCloudBackup(
  backupId: string
): Promise<{ success: boolean; stats?: BackupStats; error?: string }> {
  try {
    const token = getStoredAdminToken();
    const res = await fetch(`${API_BASE}/backups/${encodeURIComponent(backupId)}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const json = await res.json();
    if (res.ok && json.success) {
      return { success: true, stats: json.stats };
    }
    return { success: false, error: json.error || 'Failed to delete backup.' };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Network error deleting backup.' };
  }
}

