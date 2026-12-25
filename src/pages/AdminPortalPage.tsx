import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  Save,
  CheckCircle,
  CreditCard,
  Users,
  BookOpen,
  MapPin,
  FileText,
  Plus,
  ShieldCheck,
  DollarSign,
  ArrowRight,
  RefreshCw,
  Briefcase,
  MessageSquare,
  Database,
  Smartphone,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  Search,
  Filter,
  Download,
  Trash2,
  Lock,
  LogOut,
  Mail,
  Heart,
  Calendar,
  Check,
  X,
  AlertTriangle,
  UserCheck,
  LayoutDashboard,
  ShoppingBag,
  Megaphone,
  Globe,
  Building,
  Edit3,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Copy,
  RotateCcw,
  Archive,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { Course } from '../types';
import { AcademyLogo } from '../components/AcademyLogo';
import { BackupManagerPanel } from '../components/BackupManagerPanel';
import { ConfirmDialog, ToastBanner, ToastMessage } from '../components/ToastConfirm';
import { buildWhatsAppUrl } from '../utils/externalLinks';
import { getAdminStatus } from '../utils/apiClient';

const COURSE_IMAGE_PRESETS = [
  { label: 'Quran Study Hero', value: '/images/quran-study-hero.jpg' },
  { label: 'Tajweed Calligraphy', value: '/images/tajweed-calligraphy.jpg' },
  { label: 'Islamic Library Study', value: '/images/islamic-library-study.jpg' },
  { label: 'Quran Teacher Studio', value: '/images/quran-teacher-studio.jpg' },
  { label: 'Islamic Community Banner', value: '/images/islamic-community-banner.jpg' },
  { label: 'Zaitoon Organic Goods', value: '/images/zaitoon-organic-goods.jpg' },
];

// Helper to trigger instant CSV downloads from database tables
function exportToCSV(filename: string, rows: Record<string, any>[]): boolean {
  if (!rows || !rows.length) {
    return false;
  }
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          const str = val === undefined || val === null ? '' : String(val).replace(/"/g, '""');
          return `"${str}"`;
        })
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}-${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export const AdminPortalPage: React.FC = () => {
  const {
    siteSettings,
    updateSiteSettings,
    payments,
    updatePaymentStatus,
    deletePayment,
    students,
    updateStudent,
    deleteStudent,
    courses,
    addCourse,
    updateCourse,
    deleteCourse,
    reorderCourses,
    resetCoursesToDefault,
    branches,
    addBranch,
    deleteBranch,
    announcements,
    ztProducts,
    addZTProduct,
    deleteZTProduct,
    matrimonialProfiles,
    addMatrimonialProfile,
    deleteMatrimonialProfile,
    adCampaigns,
    toggleAdStatus,
    deleteAdCampaign,
    referrals,
    affiliatePartners,
    applications,
    updateApplicationStatus,
    deleteApplication,
    contactMessages,
    markContactMessageReplied,
    deleteContactMessage,
    donations,
    updateDonationStatus,
    deleteDonation,
    subscribers,
    deleteSubscriber,
    cloudSyncStatus,
    refreshFromCloud,
    setActivePage,
    walletTransactions,
    updateWalletTransactionStatus,
    deleteWalletTransaction,
    adminSession,
    adminLogin,
    adminSetup,
    adminLogout,
  } = useAcademy();

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'settings'
    | 'payments'
    | 'wallet'
    | 'students'
    | 'careers'
    | 'messages'
    | 'donations'
    | 'subscribers'
    | 'courses'
    | 'branches'
    | 'ads'
    | 'zt'
    | 'matrimonial'
    | 'backups'
  >('overview');

  // Admin Login & Setup State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [confirmSetupPin, setConfirmSetupPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(true);
  const [adminStatusLoading, setAdminStatusLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    getAdminStatus()
      .then((status) => {
        if (mounted) {
          setAdminConfigured(status.configured);
        }
      })
      .finally(() => {
        if (mounted) setAdminStatusLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [adminSession]);

  // Toast & Confirm Dialog State
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  const showToast = (text: string, type: ToastMessage['type'] = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleExport = (filename: string, rows: Record<string, any>[]) => {
    const ok = exportToCSV(filename, rows);
    if (!ok) {
      showToast('No records available to export.', 'info');
    } else {
      showToast(`Exported ${rows.length} record(s) to CSV.`, 'success');
    }
  };

  // Table Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // CRUD Form States for Courses / Branches / ZT / Matrimonial
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseTitleUrdu, setNewCourseTitleUrdu] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState<'qaida' | 'tajweed' | 'hifz' | 'translation' | 'ladies' | 'kids' | 'arabic'>('tajweed');
  const [newCourseLevel, setNewCourseLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels'>('All Levels');
  const [newCourseAudience, setNewCourseAudience] = useState<'Children' | 'Adults' | 'Ladies' | 'Everyone'>('Everyone');
  const [newCourseFeePKR, setNewCourseFeePKR] = useState(19600);
  const [newCourseFeeUSD, setNewCourseFeeUSD] = useState(70);
  const [newCourseDuration, setNewCourseDuration] = useState('6 Months');
  const [newCourseBadge, setNewCourseBadge] = useState('');
  const [newCourseImage, setNewCourseImage] = useState('/images/quran-study-hero.jpg');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseFeatures, setNewCourseFeatures] = useState(
    '1-on-1 Live Classes\n3-Day Free Trial\nMonthly Progress Report'
  );
  const [editingCourseDraft, setEditingCourseDraft] = useState<{
    course: Course;
    featuresText: string;
    syllabusText: string;
  } | null>(null);
  const [isReorderingCourses, setIsReorderingCourses] = useState(false);

  const orderedCourses = useMemo(
    () => courses.slice().sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999)),
    [courses]
  );

  const handleMoveCourse = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedCourses.length || isReorderingCourses) return;
    const nextOrder = orderedCourses.map((c) => c.id);
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    setIsReorderingCourses(true);
    const ok = await reorderCourses(nextOrder);
    setIsReorderingCourses(false);
    showToast(ok ? 'Course display order updated.' : 'Could not update course order.', ok ? 'success' : 'error');
  };

  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCity, setNewBranchCity] = useState('');
  const [newBranchCountry, setNewBranchCountry] = useState('Pakistan');
  const [newBranchPhone, setNewBranchPhone] = useState(siteSettings.whatsappNumber);
  const [newBranchManager, setNewBranchManager] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');

  const [newZTName, setNewZTName] = useState('');
  const [newZTCategory, setNewZTCategory] = useState<'Dates & Honey' | 'Ittar & Fragrances' | 'Quran Pens & Rehal' | 'Islamic Books' | 'Modest Wear'>('Dates & Honey');
  const [newZTPrice, setNewZTPrice] = useState(2500);
  const [newZTDesc, setNewZTDesc] = useState('');

  const [newMatGender, setNewMatGender] = useState<'Male' | 'Female'>('Male');
  const [newMatAge, setNewMatAge] = useState(26);
  const [newMatProfession, setNewMatProfession] = useState('');
  const [newMatCity, setNewMatCity] = useState('Rawalpindi');
  const [newMatQual, setNewMatQual] = useState('');
  const [newMatDesc, setNewMatDesc] = useState('');

  // Site Settings Form
  const [academyName, setAcademyName] = useState(siteSettings.academyName);
  const [ownerName, setOwnerName] = useState(siteSettings.ownerName);
  const [headOfficeCity, setHeadOfficeCity] = useState(siteSettings.headOfficeCity);
  const [contactNumber, setContactNumber] = useState(siteSettings.contactNumber);
  const [easyPaisaTitle, setEasyPaisaTitle] = useState(siteSettings.easyPaisaAccountTitle);
  const [easyPaisaNumber, setEasyPaisaNumber] = useState(siteSettings.easyPaisaAccountNumber);
  const [motherMemorialName, setMotherMemorialName] = useState(siteSettings.motherMemorialName);
  const [heroHeadline, setHeroHeadline] = useState(siteSettings.heroHeadline);
  const [facebookGroupUrl, setFacebookGroupUrl] = useState(
    siteSettings.facebookGroupUrl || 'https://www.facebook.com/groups/shaheenalzaitoonquranacademy'
  );
  const [facebookGroupName, setFacebookGroupName] = useState(
    siteSettings.facebookGroupName || 'Shaheen Al Zaitoon Official Facebook Community'
  );
  const [facebookGroupMembers, setFacebookGroupMembers] = useState(siteSettings.facebookGroupMembers || 92400);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Manual Cloud Sync
  const handleManualSync = async () => {
    setIsSyncing(true);
    await refreshFromCloud();
    setIsSyncing(false);
    showToast('Cloud database refreshed.', 'success');
  };

  // Login or First-Time Owner Setup Handler
  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginPin.trim()) {
      setLoginError('Please enter your admin password.');
      return;
    }

    if (!adminConfigured) {
      if (loginPin.trim().length < 8) {
        setLoginError('Owner admin password must be at least 8 characters long.');
        return;
      }
      if (loginPin.trim() !== confirmSetupPin.trim()) {
        setLoginError('Passwords do not match. Please re-enter.');
        return;
      }
      setIsLoggingIn(true);
      const res = await adminSetup(loginPin.trim(), loginEmail.trim() || undefined);
      setIsLoggingIn(false);
      if (!res.success) {
        setLoginError(res.error || 'Owner admin setup failed.');
      }
      return;
    }

    setIsLoggingIn(true);
    const result = await adminLogin(loginPin.trim(), loginEmail.trim() || undefined);
    setIsLoggingIn(false);
    if (!result.success) {
      if (result.error?.toLowerCase().includes('not initialized') || result.error?.toLowerCase().includes('setup')) {
        setAdminConfigured(false);
      }
      setLoginError(result.error || 'Authentication failed. Check your credentials.');
    }
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateSiteSettings({
      academyName,
      ownerName,
      headOfficeCity,
      contactNumber,
      whatsappNumber: contactNumber,
      easyPaisaAccountTitle: easyPaisaTitle,
      easyPaisaAccountNumber: easyPaisaNumber,
      motherMemorialName,
      heroHeadline,
      facebookGroupUrl,
      facebookGroupName,
      facebookGroupMembers: Number(facebookGroupMembers),
    });
    setIsSaving(false);
    setSaved(true);
    showToast('Site settings published to cloud database.', 'success');
    setTimeout(() => setSaved(false), 4000);
  };

  // Total Submissions Counter
  const totalSubmissions = useMemo(() => {
    return (
      payments.length +
      walletTransactions.length +
      students.length +
      applications.length +
      contactMessages.length +
      donations.length +
      subscribers.length
    );
  }, [payments, walletTransactions, students, applications, contactMessages, donations, subscribers]);

  // Gross Tuition Revenue
  const totalTuitionPKR = useMemo(() => {
    return payments.reduce((sum, p) => sum + (p.amountPKR || 0), 0);
  }, [payments]);

  // Total Wallet Deposit & Withdraw Volume
  const totalWalletDepositPKR = useMemo(() => {
    return walletTransactions
      .filter((t) => t.type === 'deposit')
      .reduce((sum, t) => sum + (t.amountPKR || 0), 0);
  }, [walletTransactions]);

  const totalWalletWithdrawPKR = useMemo(() => {
    return walletTransactions
      .filter((t) => t.type === 'withdraw')
      .reduce((sum, t) => sum + (t.amountPKR || 0), 0);
  }, [walletTransactions]);

  // Total Donations PKR
  const totalDonationsPKR = useMemo(() => {
    return donations.reduce((sum, d) => sum + (d.amountPKR || 0), 0);
  }, [donations]);

  // Filtered Payments
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        !searchQuery ||
        p.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.transactionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.courseTitle.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'all' || p.status.toLowerCase() === statusFilter.toLowerCase();
      const matchStart = !startDate || p.date >= startDate;
      const matchEnd = !endDate || p.date <= endDate;
      return matchSearch && matchStatus && matchStart && matchEnd;
    });
  }, [payments, searchQuery, statusFilter, startDate, endDate]);

  // Filtered Wallet Transactions
  const filteredWalletTransactions = useMemo(() => {
    return walletTransactions.filter((tx) => {
      const matchSearch =
        !searchQuery ||
        tx.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.userPhone.includes(searchQuery) ||
        (tx.transactionId && tx.transactionId.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchStatus = statusFilter === 'all' || tx.status.toLowerCase() === statusFilter.toLowerCase();
      const matchStart = !startDate || tx.date >= startDate;
      const matchEnd = !endDate || tx.date <= endDate;
      return matchSearch && matchStatus && matchStart && matchEnd;
    });
  }, [walletTransactions, searchQuery, statusFilter, startDate, endDate]);

  // Filtered Students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        !searchQuery ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.guardianName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'all' || s.feeStatus.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [students, searchQuery, statusFilter]);

  // Filtered Applications
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchSearch =
        !searchQuery ||
        (app.fullName || app.applicantName).toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.phone.includes(searchQuery) ||
        app.city.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'all' || app.status.toLowerCase() === statusFilter.toLowerCase();
      const matchDate = (!startDate || (app.appliedDate || app.date) >= startDate) && (!endDate || (app.appliedDate || app.date) <= endDate);
      return matchSearch && matchStatus && matchDate;
    });
  }, [applications, searchQuery, statusFilter, startDate, endDate]);

  // Filtered Messages
  const filteredMessages = useMemo(() => {
    return contactMessages.filter((m) => {
      const matchSearch =
        !searchQuery ||
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.phone && m.phone.includes(searchQuery)) ||
        (m.email && m.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.subject && m.subject.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchStatus = statusFilter === 'all' || m.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [contactMessages, searchQuery, statusFilter]);

  // Filtered Donations
  const filteredDonations = useMemo(() => {
    return donations.filter((d) => {
      const matchSearch =
        !searchQuery ||
        d.donorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.transactionId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === 'all' || d.status.toLowerCase() === statusFilter.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [donations, searchQuery, statusFilter]);

  // Filtered Subscribers
  const filteredSubscribers = useMemo(() => {
    return subscribers.filter((sub) => {
      return !searchQuery || sub.email.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [subscribers, searchQuery]);

  // -------------------------------------------------------------------------
  // RESTRICTED AUTHENTICATION GATE (First-Time Owner Setup or Admin Login)
  // -------------------------------------------------------------------------
  if (!adminSession) {
    return (
      <div className="bg-red-950 text-white min-h-screen py-16 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-gradient-to-b from-red-900 via-red-950 to-amber-950 border-2 border-amber-500/60 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-3">
            <div className="mx-auto flex justify-center">
              <AcademyLogo size="lg" shape="rounded" glowEffect={true} />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold uppercase tracking-wider border border-amber-400/30">
              <Lock className="w-3.5 h-3.5" />
              <span>Owner & Admin Security Gate</span>
            </div>
            <h1 className="text-2xl font-serif font-bold text-amber-100">
              {adminStatusLoading
                ? 'Checking Security Status...'
                : !adminConfigured
                ? 'First-Time Owner Admin Setup'
                : 'Admin Portal Sign In'}
            </h1>
            <p className="text-xs text-red-200">
              {!adminConfigured
                ? `Create a secure owner administrator password (minimum 8 characters) to lock ${siteSettings.academyName}.`
                : `Restricted management console for Founder ${siteSettings.ownerName} and authorized Rawalpindi HQ administration.`}
            </p>
          </div>

          {loginError && (
            <div className="bg-red-900/90 border border-red-500 text-red-100 p-3 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-300 flex-shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          {adminStatusLoading ? (
            <div className="flex items-center justify-center py-6">
              <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">
                  Admin Email (Optional)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-red-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@academy.example"
                    autoComplete="email"
                    className="w-full bg-red-950 border border-red-700 text-white rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">
                  {!adminConfigured ? 'Create Owner Password (min 8 chars)' : 'Admin Security Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-red-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value)}
                    placeholder={!adminConfigured ? 'Minimum 8 characters' : 'Enter admin password'}
                    autoComplete={!adminConfigured ? 'new-password' : 'current-password'}
                    className="w-full bg-red-950 border border-red-700 text-white rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-amber-400 font-mono"
                  />
                </div>
              </div>

              {!adminConfigured && (
                <div>
                  <label className="block text-xs font-bold text-amber-200 mb-1">
                    Confirm Owner Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-red-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      required
                      value={confirmSetupPin}
                      onChange={(e) => setConfirmSetupPin(e.target.value)}
                      placeholder="Re-enter owner password"
                      autoComplete="new-password"
                      className="w-full bg-red-950 border border-red-700 text-white rounded-xl pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-amber-400 font-mono"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-red-950 font-bold py-3 rounded-xl text-xs shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoggingIn ? (
                  <div className="w-4 h-4 border-2 border-red-950 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {isLoggingIn
                    ? 'Authenticating...'
                    : !adminConfigured
                    ? 'Create Owner Account & Enter'
                    : 'Sign In as Super Admin'}
                </span>
              </button>
            </form>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => setActivePage('home')}
              className="text-xs text-red-300 hover:text-amber-300 underline"
            >
              Return to Public Academy Homepage
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // AUTHENTICATED ADMIN CONSOLE
  // -------------------------------------------------------------------------
  return (
    <div className="bg-red-950 text-white min-h-screen py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header & Session Bar */}
        <div className="bg-gradient-to-r from-red-900 via-amber-950 to-red-900 border-2 border-amber-500/50 rounded-2xl p-6 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AcademyLogo size="lg" shape="rounded" glowEffect={true} />
            <div>
              <div className="text-xs uppercase font-extrabold text-amber-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Super Admin & Owner Control Center</span>
              </div>
              <h1 className="text-2xl font-serif font-bold text-amber-100">
                {siteSettings.academyName}
              </h1>
              <p className="text-xs text-red-200">
                Authenticated as: <strong className="text-white">{adminSession.adminName}</strong> ({adminSession.email}) • HQ Rawalpindi, Pakistan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* EasyPaisa Tag */}
            <div className="flex items-center gap-2 bg-red-950 p-2 rounded-xl border border-amber-500/30 text-xs">
              <span className="text-red-300">EasyPaisa:</span>
              <span className="font-mono font-bold text-emerald-400">{siteSettings.easyPaisaAccountNumber}</span>
            </div>

            {/* Cloud Database Sync Status */}
            <div className="flex items-center gap-2 bg-red-950/90 p-2 rounded-xl border border-emerald-500/40 text-xs">
              <Database className="w-4 h-4 text-emerald-400" />
              <div className="flex flex-col text-[11px] leading-tight">
                <span className="text-emerald-300 font-bold">Cloud Database</span>
                <span className="text-[10px] text-red-200 capitalize">
                  {cloudSyncStatus === 'syncing' ? 'Syncing...' : cloudSyncStatus === 'synced' ? 'Live & Persistent' : 'Offline Mode'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                title="Refresh latest data from cloud database"
                className="bg-emerald-700 hover:bg-emerald-600 text-white p-1.5 rounded-lg text-xs flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="text-[10px] font-bold">Sync</span>
              </button>
            </div>

            {/* Logout Button */}
            <button
              onClick={adminLogout}
              className="bg-red-800 hover:bg-red-700 text-white text-xs font-bold px-3 py-2 rounded-xl border border-red-600 flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Global Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-red-800 pb-3">
          <button
            onClick={() => { setActiveTab('overview'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'overview' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Overview ({totalSubmissions})</span>
          </button>

          <button
            onClick={() => { setActiveTab('payments'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'payments' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Payments ({payments.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('wallet'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'wallet' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Wallet ({walletTransactions.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('students'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'students' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Admissions ({students.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('careers'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'careers' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Teachers ({applications.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('messages'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'messages' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Inquiries ({contactMessages.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('donations'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'donations' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Donations ({donations.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('subscribers'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'subscribers' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Subscribers ({subscribers.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('courses'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'courses' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Courses ({courses.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('branches'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'branches' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Branches ({branches.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('ads'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'ads' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Ads ({adCampaigns.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('zt'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'zt' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>ZT Store ({ztProducts.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('matrimonial'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'matrimonial' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Nikah Bureau ({matrimonialProfiles.length})</span>
          </button>

          <button
            onClick={() => { setActiveTab('settings'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'settings' ? 'bg-amber-500 text-red-950 shadow-lg' : 'bg-red-900/60 text-red-200 hover:bg-red-900'
            }`}
          >
            Site Settings &amp; CMS
          </button>

          <button
            onClick={() => { setActiveTab('backups'); setSearchQuery(''); setStatusFilter('all'); }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'backups'
                ? 'bg-emerald-500 text-red-950 shadow-lg'
                : 'bg-emerald-900/60 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-900'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Backup &amp; Restore</span>
          </button>

          <button
            onClick={() => setActivePage('google-ecosystem')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold transition-all bg-emerald-700 hover:bg-emerald-600 text-white ml-auto flex items-center gap-1.5 shadow-md"
          >
            <span>Google AdSense Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* ------------------------------------------------------------------- */}
        {/* TAB 1: OVERVIEW DASHBOARD */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Total Submissions Hero Banner */}
            <div className="bg-gradient-to-r from-red-900 via-amber-950 to-red-900 border-2 border-amber-500/50 rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider border border-emerald-400/30">
                  <Database className="w-3.5 h-3.5" />
                  <span>Real-time Permanent Storage Active</span>
                </div>
                <h2 className="text-3xl font-serif font-black text-amber-100">
                  {totalSubmissions} Total Submissions in Database
                </h2>
                <p className="text-xs text-red-200 max-w-xl">
                  Every student admission, fee payment, teacher application, wallet transaction, inquiry, donation, and subscriber is persistently synchronized across sessions.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() =>
                    handleExport('shaheen-all-submissions-summary', [
                      {
                        TotalSubmissions: totalSubmissions,
                        AdmissionsCount: students.length,
                        PaymentsCount: payments.length,
                        TotalTuitionPKR: totalTuitionPKR,
                        WalletTransactionsCount: walletTransactions.length,
                        WalletDepositsPKR: totalWalletDepositPKR,
                        WalletWithdrawalsPKR: totalWalletWithdrawPKR,
                        TeacherApplicationsCount: applications.length,
                        InquiriesCount: contactMessages.length,
                        DonationsCount: donations.length,
                        DonationsPKR: totalDonationsPKR,
                        SubscribersCount: subscribers.length,
                        ExportDate: new Date().toISOString(),
                      },
                    ])
                  }
                  className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Executive Summary CSV</span>
                </button>
              </div>
            </div>

            {/* 8-Point Stat Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Gross Tuition Revenue */}
              <div
                onClick={() => setActiveTab('payments')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Tuition Fee Revenue</span>
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  Rs. {totalTuitionPKR.toLocaleString()}
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>{payments.length} verified receipts</span>
                  <span className="text-emerald-400 font-bold">Direct EasyPaisa</span>
                </div>
              </div>

              {/* Card 2: Student Admissions */}
              <div
                onClick={() => setActiveTab('students')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Student Admissions</span>
                  <Users className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  {students.length} Students
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>Across 3 8-hr shifts</span>
                  <span className="text-emerald-400 font-bold">100% Active</span>
                </div>
              </div>

              {/* Card 3: Teacher Applications (Rs. 50,000 Starting Salary) */}
              <div
                onClick={() => setActiveTab('careers')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Teacher Applications</span>
                  <Briefcase className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  {applications.length} Applicants
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span className="text-emerald-300 font-bold">Min Rs. 50,000 PKR</span>
                  <span className="text-amber-300">Shifts 1, 2 & 3</span>
                </div>
              </div>

              {/* Card 4: Digital Wallet Volume */}
              <div
                onClick={() => setActiveTab('wallet')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Wallet Deposits</span>
                  <Wallet className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  Rs. {totalWalletDepositPKR.toLocaleString()}
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>{walletTransactions.length} transactions</span>
                  <span className="text-amber-300 font-bold">Out: Rs. {totalWalletWithdrawPKR.toLocaleString()}</span>
                </div>
              </div>

              {/* Card 5: Inquiries & Messages */}
              <div
                onClick={() => setActiveTab('messages')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Contact Inquiries</span>
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  {contactMessages.length} Messages
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>{contactMessages.filter((m) => m.status === 'Unread').length} unread</span>
                  <span className="text-emerald-400">WhatsApp Desk</span>
                </div>
              </div>

              {/* Card 6: Sadaqah & Donations */}
              <div
                onClick={() => setActiveTab('donations')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Sadaqah Jariyah</span>
                  <Heart className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  Rs. {totalDonationsPKR.toLocaleString()}
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>{donations.length} donor sponsorships</span>
                  <span className="text-rose-300">Zaitoon Bibi Fund</span>
                </div>
              </div>

              {/* Card 7: Newsletter Subscribers */}
              <div
                onClick={() => setActiveTab('subscribers')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Newsletter Audience</span>
                  <Mail className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-serif font-black text-white">
                  {subscribers.length} Subscribers
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>Daily Quran Ayah & News</span>
                  <span className="text-emerald-400">Active</span>
                </div>
              </div>

              {/* Card 8: Ecosystem & Shifts */}
              <div
                onClick={() => setActivePage('google-ecosystem')}
                className="bg-red-900/60 hover:bg-red-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-amber-300 uppercase">Global Ecosystem</span>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-serif font-black text-amber-300">
                  3 Shifts (8h each)
                </div>
                <div className="text-[11px] text-stone-300 flex items-center justify-between">
                  <span>7h teaching + 1h break</span>
                  <span className="text-emerald-400">24/7 PKT</span>
                </div>
              </div>

              {/* Card 9: Full Website Backup System */}
              <div
                onClick={() => setActiveTab('backups')}
                className="bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/50 rounded-2xl p-5 space-y-2 cursor-pointer transition shadow sm:col-span-2 lg:col-span-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Archive className="w-5 h-5 text-emerald-400" />
                    <span className="text-sm font-serif font-bold text-amber-200">
                      Complete Website Backup &amp; Restore System (مکمل بیک اپ سسٹم)
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                    <span>Open Backup Manager</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
                <p className="text-[11px] text-red-100/90">
                  Create snapshots, download full JSON or CSV backups, upload &amp; restore all 20 website modules with automatic daily backups &amp; SHA-256 verification.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 2: PAYMENTS VERIFICATION */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'payments' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200">
                  Fee & Commission Receipts Verification
                </h2>
                <p className="text-xs text-red-200">
                  Payments received directly via EasyPaisa ({siteSettings.easyPaisaAccountNumber}) & Bank Accounts for Owner {siteSettings.ownerName}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-payments', filteredPayments)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-xs font-bold px-3 py-1 rounded-full">
                  Total: {filteredPayments.length}
                </span>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-red-950/80 p-3.5 rounded-2xl border border-red-800">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search student, course, TID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                >
                  <option value="all">All Statuses</option>
                  <option value="Approved">Approved</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl px-2 py-1.5 text-[11px]"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl px-2 py-1.5 text-[11px]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Course</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Method</th>
                    <th className="p-3">Transaction ID (TID)</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-bold text-white">{p.studentName}</td>
                      <td className="p-3 text-red-200">{p.courseTitle}</td>
                      <td className="p-3 font-bold text-emerald-400">Rs. {p.amountPKR}</td>
                      <td className="p-3">{p.paymentMethod}</td>
                      <td className="p-3 font-mono text-amber-300 font-bold">{p.transactionId}</td>
                      <td className="p-3 text-red-300">{p.date}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === 'Approved'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {p.status !== 'Approved' && (
                            <button
                              onClick={() => updatePaymentStatus(p.id, 'Approved')}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1 rounded text-[11px]"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() =>
                              setPendingDelete({
                                title: 'Delete Payment Receipt',
                                message: `Permanently delete payment receipt ${p.transactionId} for ${p.studentName}?`,
                                onConfirm: async () => {
                                  await deletePayment(p.id);
                                  showToast('Payment record deleted.', 'success');
                                },
                              })
                            }
                            className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                            title="Delete receipt"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 3: WALLET DEPOSITS & WITHDRAWALS */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'wallet' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-amber-400" />
                  <span>Wallet Deposits & Withdrawals Manager</span>
                </h2>
                <p className="text-xs text-stone-300 font-urdu mt-0.5">
                  ڈپازٹ اور ودڈرا درخواستوں کی تصدیق اور آن لائن منظوری
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-wallet-transactions', filteredWalletTransactions)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={() => setActivePage('wallet')}
                  className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <span>Open Wallet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-red-950/80 p-3.5 rounded-2xl border border-red-800">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search user, phone, TID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                >
                  <option value="all">All Statuses</option>
                  <option value="Approved">Approved</option>
                  <option value="Completed">Completed</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl px-2 py-1.5 text-[11px]"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl px-2 py-1.5 text-[11px]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Type & Date</th>
                    <th className="p-3">User & Contact</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Method & Account</th>
                    <th className="p-3">TID / Ref</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredWalletTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-red-900/80">
                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-bold text-[10px] px-2 py-0.5 rounded-full ${
                            tx.type === 'deposit'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {tx.type === 'deposit' ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {tx.type === 'deposit' ? 'Deposit' : 'Withdraw'}
                        </span>
                        <div className="text-[10px] text-stone-400 mt-0.5">{tx.date}</div>
                      </td>

                      <td className="p-3">
                        <div className="font-bold text-white">{tx.userName}</div>
                        <div className="text-[10px] font-mono text-stone-300">{tx.userPhone}</div>
                      </td>

                      <td className="p-3 font-bold whitespace-nowrap">
                        <span className={tx.type === 'deposit' ? 'text-emerald-400' : 'text-amber-300'}>
                          Rs. {tx.amountPKR.toLocaleString()} PKR
                        </span>
                      </td>

                      <td className="p-3">
                        <div className="font-bold text-stone-200">{tx.method}</div>
                        <div className="text-[10px] text-stone-400 font-mono">{tx.accountNumberOrIban}</div>
                      </td>

                      <td className="p-3 font-mono text-[11px] text-stone-300">
                        {tx.transactionId || tx.id}
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            tx.status === 'Approved' || tx.status === 'Completed'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : tx.status === 'Rejected'
                              ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {tx.status !== 'Approved' && tx.status !== 'Completed' && (
                            <button
                              onClick={() =>
                                updateWalletTransactionStatus(
                                  tx.id,
                                  tx.type === 'deposit' ? 'Approved' : 'Completed',
                                  'Approved by Super Admin'
                                )
                              }
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-1 rounded text-[10px] transition"
                            >
                              {tx.type === 'deposit' ? 'Approve' : 'Mark Paid'}
                            </button>
                          )}
                          <button
                            onClick={() =>
                              setPendingDelete({
                                title: 'Delete Wallet Transaction',
                                message: `Permanently delete transaction ${tx.id} for ${tx.userName}?`,
                                onConfirm: async () => {
                                  await deleteWalletTransaction(tx.id);
                                  showToast('Wallet transaction removed.', 'success');
                                },
                              })
                            }
                            className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                            title="Delete transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 4: STUDENTS ADMISSIONS */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'students' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200">
                  Enrolled Students & Admissions ({filteredStudents.length})
                </h2>
                <p className="text-xs text-red-200">Manage student records, fee status, and attendance</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-students', filteredStudents)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={() => setActivePage('admissions')}
                  className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Admission</span>
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="bg-red-950/80 p-3 rounded-xl border border-red-800 flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search student name, guardian, ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-red-900/80 border border-red-700 text-white rounded-xl px-3 py-1.5 text-xs"
              >
                <option value="all">All Fee Status</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Guardian</th>
                    <th className="p-3">Attendance</th>
                    <th className="p-3">Current Para</th>
                    <th className="p-3">Fee Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-mono text-amber-300">{s.id}</td>
                      <td className="p-3 font-bold text-white">{s.name}</td>
                      <td className="p-3 text-red-200">{s.guardianName}</td>
                      <td className="p-3 text-emerald-400 font-bold">{s.attendanceRate}%</td>
                      <td className="p-3 font-bold text-amber-200">Para {s.currentPara}</td>
                      <td className="p-3">
                        <select
                          value={s.feeStatus}
                          onChange={(e) => updateStudent(s.id, { feeStatus: e.target.value as any })}
                          className="bg-red-950 border border-red-700 text-white rounded px-2 py-0.5 text-[10px] font-bold"
                        >
                          <option value="Paid">Paid</option>
                          <option value="Pending">Pending</option>
                          <option value="Overdue">Overdue</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() =>
                            setPendingDelete({
                              title: 'Delete Student Record',
                              message: `Permanently remove student record for ${s.name}?`,
                              onConfirm: async () => {
                                await deleteStudent(s.id);
                                showToast('Student record deleted.', 'success');
                              },
                            })
                          }
                          className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                          title="Delete student"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 5: TEACHERS & CAREERS (Rs. 50,000 STARTING SALARY STANDARDS) */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'careers' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-amber-400" />
                  <span>Teacher & Qari Recruitment Applications ({filteredApplications.length})</span>
                </h2>
                <p className="text-xs text-red-200">
                  Fixed starting salary standard: <strong>Rs. 50,000 PKR</strong> minimum with tenure-based increments across 3 8-hour shifts.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-teacher-applications', filteredApplications)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="bg-red-950/80 p-3 rounded-xl border border-red-800 flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search applicant name, phone, city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-red-900/80 border border-red-700 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-red-900/80 border border-red-700 text-white rounded-xl px-3 py-1.5 text-xs"
              >
                <option value="all">All Application Status</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Audition Scheduled">Audition Scheduled</option>
                <option value="Accepted">Accepted</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Ref ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Starting Salary (Rs. 50k Standard)</th>
                    <th className="p-3">Shift</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredApplications.map((app) => (
                    <tr key={app.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-mono text-amber-300">{app.id}</td>
                      <td className="p-3 font-bold text-white">{app.fullName || app.applicantName}</td>
                      <td className="p-3 font-mono text-emerald-400">
                        <a
                          href={buildWhatsAppUrl(app.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          {app.phone}
                        </a>
                      </td>
                      <td className="p-3">
                        <span className="font-serif font-black text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/40 block w-fit">
                          Rs. {(app.approvedSalaryPKR || app.expectedSalaryPKR || 50000).toLocaleString()}
                        </span>
                      </td>
                      <td className="p-3 text-red-200">{app.teachingShift || '8-Hour Shift'}</td>
                      <td className="p-3">
                        <select
                          value={app.status}
                          onChange={(e) => updateApplicationStatus(app.id, e.target.value as any)}
                          className="bg-red-950 border border-red-700 text-white rounded px-2 py-0.5 text-[10px] font-bold"
                        >
                          <option value="Pending Review">Pending Review</option>
                          <option value="Audition Scheduled">Audition Scheduled</option>
                          <option value="Accepted">Accepted</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() =>
                            setPendingDelete({
                              title: 'Delete Teacher Application',
                              message: `Delete recruitment application for ${app.fullName || app.applicantName}?`,
                              onConfirm: async () => {
                                await deleteApplication(app.id);
                                showToast('Application deleted.', 'success');
                              },
                            })
                          }
                          className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                          title="Delete application"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 6: INQUIRIES & CONTACT MESSAGES */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'messages' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-amber-400" />
                  <span>Contact Desk Messages ({filteredMessages.length})</span>
                </h2>
                <p className="text-xs text-red-200">User inquiries from Contact Us and Help Support forms</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-contact-inquiries', filteredMessages)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Ticket</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Subject</th>
                    <th className="p-3">Message</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredMessages.map((msg) => (
                    <tr key={msg.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-mono text-amber-300">{msg.id}</td>
                      <td className="p-3 font-bold text-white">{msg.name}</td>
                      <td className="p-3 font-mono text-emerald-400">
                        {msg.phone && (
                          <a
                            href={buildWhatsAppUrl(msg.phone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline block"
                          >
                            {msg.phone}
                          </a>
                        )}
                        {msg.email && <span className="text-[10px] text-stone-300 block">{msg.email}</span>}
                      </td>
                      <td className="p-3 text-amber-200 font-semibold">{msg.subject}</td>
                      <td className="p-3 text-red-100 max-w-xs truncate" title={msg.message}>{msg.message}</td>
                      <td className="p-3 text-red-300">{msg.date}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            msg.status === 'Replied'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          }`}
                        >
                          {msg.status}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {msg.status !== 'Replied' && (
                            <button
                              onClick={() => markContactMessageReplied(msg.id)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2 py-1 rounded text-[10px]"
                            >
                              Mark Replied
                            </button>
                          )}
                          <button
                            onClick={() =>
                              setPendingDelete({
                                title: 'Delete Inquiry Message',
                                message: `Permanently delete inquiry from ${msg.name}?`,
                                onConfirm: async () => {
                                  await deleteContactMessage(msg.id);
                                  showToast('Message deleted.', 'success');
                                },
                              })
                            }
                            className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                            title="Delete message"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 7: DONATIONS & SADAQAH JARIYAH */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'donations' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-400" />
                  <span>Sadaqah Jariyah & Orphan Fund Donations ({filteredDonations.length})</span>
                </h2>
                <p className="text-xs text-red-200">
                  Dedicated as Isal-e-Sawab for Zaitoon Bibi • Total Collected: Rs. {totalDonationsPKR.toLocaleString()} PKR
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-donations', filteredDonations)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Ref ID</th>
                    <th className="p-3">Donor Name</th>
                    <th className="p-3">Amount PKR</th>
                    <th className="p-3">Method</th>
                    <th className="p-3">Transaction ID (TID)</th>
                    <th className="p-3">Purpose</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredDonations.map((d) => (
                    <tr key={d.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-mono text-amber-300">{d.id}</td>
                      <td className="p-3 font-bold text-white">{d.donorName}</td>
                      <td className="p-3 font-bold text-emerald-400">Rs. {d.amountPKR.toLocaleString()}</td>
                      <td className="p-3">{d.paymentMethod}</td>
                      <td className="p-3 font-mono text-amber-300">{d.transactionId}</td>
                      <td className="p-3 text-stone-300">{d.purpose || 'Sadaqah'}</td>
                      <td className="p-3 text-red-300">{d.date}</td>
                      <td className="p-3">
                        <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold">
                          {d.status}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <button
                          onClick={() =>
                            setPendingDelete({
                              title: 'Delete Donation Record',
                              message: `Permanently delete donation record from ${d.donorName}?`,
                              onConfirm: async () => {
                                await deleteDonation(d.id);
                                showToast('Donation record deleted.', 'success');
                              },
                            })
                          }
                          className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                          title="Delete donation"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 8: NEWSLETTER SUBSCRIBERS */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'subscribers' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-amber-400" />
                  <span>Newsletter Subscribers ({filteredSubscribers.length})</span>
                </h2>
                <p className="text-xs text-red-200">Registered emails for daily Quran verses, Tajweed tips and updates</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExport('shaheen-newsletter-subscribers', filteredSubscribers)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Subscriber ID</th>
                    <th className="p-3">Email Address</th>
                    <th className="p-3">Subscribed Date</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {filteredSubscribers.map((sub) => (
                    <tr key={sub.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-mono text-amber-300">{sub.id}</td>
                      <td className="p-3 font-bold text-white">{sub.email}</td>
                      <td className="p-3 text-red-300">{sub.date}</td>
                      <td className="p-3">
                        <button
                          onClick={() =>
                            setPendingDelete({
                              title: 'Remove Subscriber',
                              message: `Remove ${sub.email} from newsletter subscribers?`,
                              onConfirm: async () => {
                                await deleteSubscriber(sub.id);
                                showToast('Subscriber removed.', 'success');
                              },
                            })
                          }
                          className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                          title="Delete subscriber"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 9: SITE SETTINGS & CMS */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200">
                  Global Academy Settings & EasyPaisa Accounts
                </h2>
                <p className="text-xs text-red-200">
                  Saved settings persist directly into the cloud JSON database and reflect across all pages.
                </p>
              </div>

              {saved && (
                <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-400 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Changes Published Successfully!</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-amber-200 font-bold text-xs mb-1">Academy Name</label>
                <input
                  type="text"
                  value={academyName}
                  onChange={(e) => setAcademyName(e.target.value)}
                  className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-amber-200 font-bold text-xs mb-1">Founder / Owner Name</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-amber-200 font-bold text-xs mb-1">Head Office City</label>
                <input
                  type="text"
                  value={headOfficeCity}
                  onChange={(e) => setHeadOfficeCity(e.target.value)}
                  className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-amber-200 font-bold text-xs mb-1">Contact / WhatsApp Number</label>
                <input
                  type="text"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-amber-200 font-bold text-xs mb-1">EasyPaisa Account Title</label>
                <input
                  type="text"
                  value={easyPaisaTitle}
                  onChange={(e) => setEasyPaisaTitle(e.target.value)}
                  className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-amber-200 font-bold text-xs mb-1">EasyPaisa Account Number</label>
                <input
                  type="text"
                  value={easyPaisaNumber}
                  onChange={(e) => setEasyPaisaNumber(e.target.value)}
                  className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs font-mono font-bold text-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-amber-200 font-bold text-xs mb-1">Homepage Hero Headline</label>
              <input
                type="text"
                value={heroHeadline}
                onChange={(e) => setHeroHeadline(e.target.value)}
                className="w-full bg-red-950 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
              />
            </div>

            {/* Facebook Group Single Configuration Section */}
            <div className="bg-red-950/80 border-2 border-[#1877F2]/60 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-[#1877F2] font-bold text-sm">
                <Sparkles className="w-4 h-4 text-[#1877F2]" />
                <span>Facebook Group Integration Single-Point Configuration</span>
              </div>
              <p className="text-[11px] text-red-200">
                Updating the URL below changes the link across the entire website instantly.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="sm:col-span-2">
                  <label className="block text-blue-300 font-bold mb-1">Official Facebook Group URL</label>
                  <input
                    type="url"
                    value={facebookGroupUrl}
                    onChange={(e) => setFacebookGroupUrl(e.target.value)}
                    placeholder="https://www.facebook.com/groups/YOUR_GROUP_LINK"
                    className="w-full bg-slate-900 border border-[#1877F2]/60 font-mono text-blue-200 font-bold rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-blue-300 font-bold mb-1">Facebook Group Display Name</label>
                  <input
                    type="text"
                    value={facebookGroupName}
                    onChange={(e) => setFacebookGroupName(e.target.value)}
                    className="w-full bg-slate-900 border border-red-700 text-white rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-blue-300 font-bold mb-1">Member Count Display</label>
                  <input
                    type="number"
                    value={facebookGroupMembers}
                    onChange={(e) => setFacebookGroupMembers(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-red-700 font-mono text-amber-300 font-bold rounded-xl px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold text-xs px-6 py-3 rounded-xl shadow flex items-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-red-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{isSaving ? 'Saving to Cloud Database...' : 'Save & Publish Changes'}</span>
            </button>
          </form>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 10: COURSES MANAGER */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'courses' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-400" />
                  <span>
                    Courses Catalog Manager ({courses.filter((c) => c.isVisible !== false).length} visible /{' '}
                    {courses.length} total)
                  </span>
                </h2>
                <p className="text-xs text-red-200">
                  Customize every course, toggle visibility on website, reorder display order, duplicate, or reset catalog.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      title: 'Reset Course Catalog',
                      message:
                        'Restore all courses back to the default academy catalog? Custom courses, order changes, and edits will be reset.',
                      onConfirm: async () => {
                        const ok = await resetCoursesToDefault();
                        showToast(
                          ok ? 'Course catalog restored to defaults.' : 'Failed to reset catalog.',
                          ok ? 'success' : 'error'
                        );
                      },
                    })
                  }
                  className="bg-red-950 hover:bg-red-800 text-amber-200 border border-amber-500/40 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Default Courses</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('shaheen-courses', orderedCourses)}
                  className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Add Custom Course Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCourseTitle.trim()) return;
                const parsedFeatures = newCourseFeatures
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean);
                const ok = await addCourse({
                  id: `c-${Date.now().toString().slice(-6)}`,
                  title: newCourseTitle.trim(),
                  titleUrdu: newCourseTitleUrdu.trim() || undefined,
                  category: newCourseCategory,
                  description:
                    newCourseDesc.trim() || '1-on-1 live online Quran classes with certified instructors.',
                  duration: newCourseDuration.trim() || '6 Months',
                  level: newCourseLevel,
                  targetAudience: newCourseAudience,
                  feePKR: Number(newCourseFeePKR) || 19600,
                  feeUSD: Number(newCourseFeeUSD) || 70,
                  image: newCourseImage.trim() || '/images/quran-study-hero.jpg',
                  customBadge: newCourseBadge.trim() || undefined,
                  isVisible: true,
                  displayOrder: orderedCourses.length,
                  features: parsedFeatures.length
                    ? parsedFeatures
                    : ['1-on-1 Live Classes', '3-Day Free Trial', 'Monthly Progress Report'],
                  syllabus: ['Fundamentals & Pronunciation', 'Applied Recitation Practice'],
                });
                if (ok) {
                  setNewCourseTitle('');
                  setNewCourseTitleUrdu('');
                  setNewCourseBadge('');
                  setNewCourseDesc('');
                  showToast('New custom course added to catalog.', 'success');
                } else {
                  showToast('Failed to add course.', 'error');
                }
              }}
              className="bg-red-950/80 p-4 rounded-2xl border border-red-800 space-y-3 text-xs"
            >
              <div className="font-bold text-amber-300 text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Add New Custom Course (اپنی مرضی کا نیا کورس شامل کریں)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Course Title *"
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Urdu Title (اختیاری)"
                  value={newCourseTitleUrdu}
                  onChange={(e) => setNewCourseTitleUrdu(e.target.value)}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <select
                  value={newCourseCategory}
                  onChange={(e) => setNewCourseCategory(e.target.value as Course['category'])}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                >
                  <option value="qaida">Category: Qaida</option>
                  <option value="tajweed">Category: Tajweed</option>
                  <option value="hifz">Category: Hifz</option>
                  <option value="translation">Category: Translation</option>
                  <option value="ladies">Category: Ladies</option>
                  <option value="kids">Category: Kids</option>
                  <option value="arabic">Category: Arabic</option>
                </select>
                <select
                  value={newCourseAudience}
                  onChange={(e) => setNewCourseAudience(e.target.value as Course['targetAudience'])}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                >
                  <option value="Everyone">Audience: Everyone</option>
                  <option value="Children">Audience: Children</option>
                  <option value="Adults">Audience: Adults</option>
                  <option value="Ladies">Audience: Ladies</option>
                </select>
                <select
                  value={newCourseLevel}
                  onChange={(e) => setNewCourseLevel(e.target.value as Course['level'])}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                >
                  <option value="All Levels">Level: All Levels</option>
                  <option value="Beginner">Level: Beginner</option>
                  <option value="Intermediate">Level: Intermediate</option>
                  <option value="Advanced">Level: Advanced</option>
                </select>
                <input
                  type="text"
                  placeholder="Duration (e.g. 6 Months)"
                  value={newCourseDuration}
                  onChange={(e) => setNewCourseDuration(e.target.value)}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Fee PKR"
                  value={newCourseFeePKR}
                  onChange={(e) => setNewCourseFeePKR(Number(e.target.value))}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Fee USD"
                  value={newCourseFeeUSD}
                  onChange={(e) => setNewCourseFeeUSD(Number(e.target.value))}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Custom Badge (e.g. Most Popular)"
                  value={newCourseBadge}
                  onChange={(e) => setNewCourseBadge(e.target.value)}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <select
                  value={COURSE_IMAGE_PRESETS.some((p) => p.value === newCourseImage) ? newCourseImage : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') setNewCourseImage(e.target.value);
                  }}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                >
                  {COURSE_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.value} value={preset.value}>
                      Image: {preset.label}
                    </option>
                  ))}
                  <option value="custom">Custom Image URL</option>
                </select>
                <input
                  type="text"
                  placeholder="Image Path or URL"
                  value={newCourseImage}
                  onChange={(e) => setNewCourseImage(e.target.value)}
                  className="sm:col-span-2 bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <textarea
                  rows={2}
                  placeholder="Course Description..."
                  value={newCourseDesc}
                  onChange={(e) => setNewCourseDesc(e.target.value)}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
                <textarea
                  rows={2}
                  placeholder="Key Features (one per line)"
                  value={newCourseFeatures}
                  onChange={(e) => setNewCourseFeatures(e.target.value)}
                  className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold rounded-xl px-5 py-2 flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Course</span>
                </button>
              </div>
            </form>

            {/* Full Course Editor Modal/Drawer */}
            {editingCourseDraft && (
              <div className="bg-red-950 border-2 border-amber-400/70 rounded-2xl p-5 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-red-800 pb-3">
                  <div>
                    <h3 className="text-base font-serif font-bold text-amber-300 flex items-center gap-2">
                      <Edit3 className="w-4 h-4" />
                      <span>Customize Course: {editingCourseDraft.course.title}</span>
                    </h3>
                    <p className="text-[11px] text-red-300">
                      Modify title, Urdu/Arabic labels, tuition, badge, image, description, syllabus, or visibility.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingCourseDraft(null)}
                    className="p-1.5 rounded-lg bg-red-900 hover:bg-red-800 text-red-200"
                    title="Close editor"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Course Title *</label>
                    <input
                      type="text"
                      value={editingCourseDraft.course.title}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, title: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Urdu Title (Optional)</label>
                    <input
                      type="text"
                      value={editingCourseDraft.course.titleUrdu || ''}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, titleUrdu: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Arabic Title (Optional)</label>
                    <input
                      type="text"
                      value={editingCourseDraft.course.titleArabic || ''}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, titleArabic: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Category</label>
                    <select
                      value={editingCourseDraft.course.category}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: {
                            ...editingCourseDraft.course,
                            category: e.target.value as Course['category'],
                          },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    >
                      <option value="qaida">Qaida</option>
                      <option value="tajweed">Tajweed</option>
                      <option value="hifz">Hifz</option>
                      <option value="translation">Translation</option>
                      <option value="ladies">Ladies</option>
                      <option value="kids">Kids</option>
                      <option value="arabic">Arabic</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Target Audience</label>
                    <select
                      value={editingCourseDraft.course.targetAudience}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: {
                            ...editingCourseDraft.course,
                            targetAudience: e.target.value as Course['targetAudience'],
                          },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    >
                      <option value="Everyone">Everyone</option>
                      <option value="Children">Children</option>
                      <option value="Adults">Adults</option>
                      <option value="Ladies">Ladies</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Difficulty Level</label>
                    <select
                      value={editingCourseDraft.course.level}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: {
                            ...editingCourseDraft.course,
                            level: e.target.value as Course['level'],
                          },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    >
                      <option value="All Levels">All Levels</option>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Duration</label>
                    <input
                      type="text"
                      value={editingCourseDraft.course.duration}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, duration: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Monthly Fee (PKR)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingCourseDraft.course.feePKR}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, feePKR: Number(e.target.value) },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-emerald-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Monthly Fee (USD)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingCourseDraft.course.feeUSD}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, feeUSD: Number(e.target.value) },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-amber-200 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Custom Badge (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Recommended, Ramadan Special"
                      value={editingCourseDraft.course.customBadge || ''}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, customBadge: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Course Image Preset</label>
                    <select
                      value={
                        COURSE_IMAGE_PRESETS.some((p) => p.value === editingCourseDraft.course.image)
                          ? editingCourseDraft.course.image
                          : 'custom'
                      }
                      onChange={(e) => {
                        if (e.target.value !== 'custom') {
                          setEditingCourseDraft({
                            ...editingCourseDraft,
                            course: { ...editingCourseDraft.course, image: e.target.value },
                          });
                        }
                      }}
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    >
                      {COURSE_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.value} value={preset.value}>
                          {preset.label}
                        </option>
                      ))}
                      <option value="custom">Custom URL</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Image URL</label>
                    <input
                      type="text"
                      value={editingCourseDraft.course.image}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, image: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Description</label>
                    <textarea
                      rows={4}
                      value={editingCourseDraft.course.description}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, description: e.target.value },
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Features (one per line)</label>
                    <textarea
                      rows={4}
                      value={editingCourseDraft.featuresText}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          featuresText: e.target.value,
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Syllabus Topics (one per line)</label>
                    <textarea
                      rows={4}
                      value={editingCourseDraft.syllabusText}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          syllabusText: e.target.value,
                        })
                      }
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-red-800">
                  <label className="flex items-center gap-2 text-xs text-amber-200 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingCourseDraft.course.isVisible !== false}
                      onChange={(e) =>
                        setEditingCourseDraft({
                          ...editingCourseDraft,
                          course: { ...editingCourseDraft.course, isVisible: e.target.checked },
                        })
                      }
                      className="rounded border-red-700 bg-red-900 text-amber-500"
                    />
                    <span>Show this course publicly on website</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCourseDraft(null)}
                      className="px-4 py-2 rounded-xl bg-red-900 hover:bg-red-800 text-red-200 text-xs font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const c = editingCourseDraft.course;
                        if (!c.title.trim()) {
                          showToast('Course title is required.', 'error');
                          return;
                        }
                        const features = editingCourseDraft.featuresText
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean);
                        const syllabus = editingCourseDraft.syllabusText
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean);
                        const ok = await updateCourse(c.id, {
                          title: c.title.trim(),
                          titleUrdu: c.titleUrdu?.trim() || undefined,
                          titleArabic: c.titleArabic?.trim() || undefined,
                          category: c.category,
                          level: c.level,
                          targetAudience: c.targetAudience,
                          duration: c.duration.trim() || '6 Months',
                          feePKR: Number(c.feePKR) || 19600,
                          feeUSD: Number(c.feeUSD) || 70,
                          customBadge: c.customBadge?.trim() || undefined,
                          image: c.image.trim() || '/images/quran-study-hero.jpg',
                          description: c.description.trim(),
                          features,
                          syllabus,
                          isVisible: c.isVisible !== false,
                        });
                        if (ok) {
                          setEditingCourseDraft(null);
                          showToast(`Saved all customizations for "${c.title}".`, 'success');
                        } else {
                          showToast('Failed to save course changes.', 'error');
                        }
                      }}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Course Changes</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Order</th>
                    <th className="p-3">Course Title</th>
                    <th className="p-3">Category / Audience</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Monthly Fee (PKR)</th>
                    <th className="p-3">Monthly Fee (USD)</th>
                    <th className="p-3">Visibility</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {orderedCourses.map((course, idx) => {
                    const isVisible = course.isVisible !== false;
                    return (
                      <tr
                        key={course.id}
                        className={`hover:bg-red-900/80 ${!isVisible ? 'opacity-65 bg-red-950/60' : ''}`}
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-amber-300 w-5">#{idx + 1}</span>
                            <button
                              type="button"
                              disabled={idx === 0 || isReorderingCourses}
                              onClick={() => handleMoveCourse(idx, -1)}
                              className="p-1 rounded bg-red-950 hover:bg-red-800 text-amber-200 disabled:opacity-30"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderedCourses.length - 1 || isReorderingCourses}
                              onClick={() => handleMoveCourse(idx, 1)}
                              className="p-1 rounded bg-red-950 hover:bg-red-800 text-amber-200 disabled:opacity-30"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-white flex flex-wrap items-center gap-1.5">
                            <span>{course.title}</span>
                            {course.customBadge && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                {course.customBadge}
                              </span>
                            )}
                          </div>
                          {course.titleUrdu && (
                            <div className="text-[11px] text-amber-200/80 mt-0.5">{course.titleUrdu}</div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="capitalize text-amber-300 font-semibold">{course.category}</div>
                          <div className="text-[11px] text-red-200">
                            {course.targetAudience} • {course.level}
                          </div>
                        </td>
                        <td className="p-3 text-red-200">{course.duration}</td>
                        <td className="p-3 font-mono text-emerald-400">
                          <input
                            type="number"
                            defaultValue={course.feePKR}
                            key={`pkr-${course.id}-${course.feePKR}`}
                            onBlur={async (e) => {
                              const val = Number(e.target.value);
                              if (val > 0 && val !== course.feePKR) {
                                await updateCourse(course.id, { feePKR: val });
                                showToast(`Updated PKR fee for ${course.title}.`, 'success');
                              }
                            }}
                            className="w-24 bg-red-950 border border-red-700 text-emerald-300 rounded px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="p-3 font-mono text-amber-200">
                          <input
                            type="number"
                            defaultValue={course.feeUSD}
                            key={`usd-${course.id}-${course.feeUSD}`}
                            onBlur={async (e) => {
                              const val = Number(e.target.value);
                              if (val > 0 && val !== course.feeUSD) {
                                await updateCourse(course.id, { feeUSD: val });
                                showToast(`Updated USD fee for ${course.title}.`, 'success');
                              }
                            }}
                            className="w-20 bg-red-950 border border-red-700 text-amber-200 rounded px-2 py-1 text-xs"
                          />
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextVisible = !isVisible;
                              const ok = await updateCourse(course.id, { isVisible: nextVisible });
                              showToast(
                                ok
                                  ? `${course.title} is now ${nextVisible ? 'visible' : 'hidden'} on website.`
                                  : 'Failed to update visibility.',
                                ok ? 'success' : 'error'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 text-[11px] border ${
                              isVisible
                                ? 'bg-emerald-900/60 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900'
                                : 'bg-red-950 border-red-700 text-red-300 hover:bg-red-900'
                            }`}
                            title={isVisible ? 'Click to hide on website' : 'Click to show on website'}
                          >
                            {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                          </button>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCourseDraft({
                                  course: { ...course },
                                  featuresText: (course.features || []).join('\n'),
                                  syllabusText: (course.syllabus || []).join('\n'),
                                })
                              }
                              className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 px-2 py-1 rounded flex items-center gap-1 font-bold"
                              title="Edit all details"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await addCourse({
                                  ...course,
                                  id: `c-${Date.now().toString().slice(-6)}`,
                                  title: `${course.title} (Copy)`,
                                  displayOrder: orderedCourses.length,
                                });
                                showToast(
                                  ok ? `Duplicated "${course.title}".` : 'Failed to duplicate course.',
                                  ok ? 'success' : 'error'
                                );
                              }}
                              className="bg-red-950 hover:bg-red-800 border border-red-700 text-amber-200 p-1 rounded"
                              title="Duplicate course"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  title: 'Delete Course',
                                  message: `Permanently delete "${course.title}" from the course catalog?`,
                                  onConfirm: async () => {
                                    await deleteCourse(course.id);
                                    showToast('Course deleted.', 'success');
                                  },
                                })
                              }
                              className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                              title="Delete course"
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
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 11: BRANCHES MANAGER */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'branches' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-amber-400" />
                  <span>Global Academy Branches ({branches.length})</span>
                </h2>
                <p className="text-xs text-red-200">Manage Rawalpindi HQ and international regional offices</p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newBranchName.trim() || !newBranchCity.trim()) return;
                await addBranch({
                  id: `br-${Date.now().toString().slice(-5)}`,
                  name: newBranchName.trim(),
                  city: newBranchCity.trim(),
                  country: newBranchCountry.trim() || 'Pakistan',
                  address: newBranchAddress.trim() || `${newBranchCity.trim()}, ${newBranchCountry.trim()}`,
                  phone: newBranchPhone.trim() || siteSettings.whatsappNumber,
                  email: 'info@shaheenalzaitoon.com',
                  manager: newBranchManager.trim() || siteSettings.ownerName,
                  isHeadquarters: false,
                  activeStudents: 0,
                });
                setNewBranchName('');
                setNewBranchCity('');
                setNewBranchAddress('');
                showToast('New academy branch added.', 'success');
              }}
              className="grid grid-cols-1 sm:grid-cols-6 gap-3 bg-red-950/80 p-4 rounded-2xl border border-red-800 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Branch Name *"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                className="sm:col-span-2 bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                required
                placeholder="City *"
                value={newBranchCity}
                onChange={(e) => setNewBranchCity(e.target.value)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="Country"
                value={newBranchCountry}
                onChange={(e) => setNewBranchCountry(e.target.value)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="Coordinator / Manager"
                value={newBranchManager}
                onChange={(e) => setNewBranchManager(e.target.value)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold rounded-xl px-3 py-2 flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Branch</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {branches.map((branch) => (
                <div
                  key={branch.id}
                  className="bg-red-950/80 border border-red-800 rounded-2xl p-4 flex items-start justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-amber-200 text-sm flex items-center gap-2">
                      <span>{branch.name}</span>
                      {branch.isHeadquarters && (
                        <span className="bg-amber-500 text-red-950 px-2 py-0.5 rounded-full text-[10px] font-extrabold">
                          HQ
                        </span>
                      )}
                    </div>
                    <div className="text-red-200">{branch.address}</div>
                    <div className="text-emerald-300 font-mono">
                      Manager: {branch.manager} • {branch.phone}
                    </div>
                  </div>
                  {!branch.isHeadquarters && (
                    <button
                      onClick={() =>
                        setPendingDelete({
                          title: 'Delete Branch',
                          message: `Delete branch "${branch.name}" (${branch.city})?`,
                          onConfirm: async () => {
                            await deleteBranch(branch.id);
                            showToast('Branch removed.', 'success');
                          },
                        })
                      }
                      className="bg-red-800 hover:bg-red-700 text-red-200 p-1.5 rounded"
                      title="Delete branch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 12: ADS MANAGER */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'ads' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-amber-400" />
                  <span>Advertising Campaigns ({adCampaigns.length})</span>
                </h2>
                <p className="text-xs text-red-200">Pause, activate, or remove website and social ad campaigns</p>
              </div>
              <button
                onClick={() => setActivePage('ad-manager')}
                className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow"
              >
                <span>Open Full AI Ad Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Campaign</th>
                    <th className="p-3">Brand</th>
                    <th className="p-3">Placement</th>
                    <th className="p-3">Impressions / Clicks</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {adCampaigns.map((ad) => (
                    <tr key={ad.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-bold text-white">{ad.title}</td>
                      <td className="p-3 text-amber-200">{ad.targetBrand}</td>
                      <td className="p-3 text-red-200">{ad.placement}</td>
                      <td className="p-3 font-mono text-emerald-300">
                        {ad.impressions.toLocaleString()} / {ad.clicks}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ad.status === 'Active'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {ad.status}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              toggleAdStatus(ad.id);
                              showToast(`Updated status for "${ad.title}".`, 'info');
                            }}
                            className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold px-2.5 py-1 rounded text-[11px]"
                          >
                            {ad.status === 'Active' ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            onClick={() =>
                              setPendingDelete({
                                title: 'Delete Ad Campaign',
                                message: `Permanently delete ad campaign "${ad.title}"?`,
                                onConfirm: async () => {
                                  await deleteAdCampaign(ad.id);
                                  showToast('Campaign deleted.', 'success');
                                },
                              })
                            }
                            className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                            title="Delete campaign"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 13: ZT TRADERS PRODUCTS MANAGER */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'zt' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-amber-400" />
                  <span>Zaitoon Traders Catalog ({ztProducts.length})</span>
                </h2>
                <p className="text-xs text-red-200">Add or remove Islamic store items directly from the admin panel</p>
              </div>
              <button
                onClick={() => handleExport('shaheen-zt-products', ztProducts)}
                className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newZTName.trim()) return;
                await addZTProduct({
                  id: `zt-${Date.now().toString().slice(-5)}`,
                  name: newZTName.trim(),
                  category: newZTCategory,
                  pricePKR: Number(newZTPrice),
                  originalPricePKR: Math.round(Number(newZTPrice) * 1.15),
                  image: '/images/zaitoon-organic-goods.jpg',
                  description: newZTDesc.trim() || 'Pure verified Sunnah & Islamic store product.',
                  inStock: true,
                  isFeatured: false,
                  rating: 5.0,
                });
                setNewZTName('');
                setNewZTDesc('');
                showToast('New ZT Traders product added.', 'success');
              }}
              className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-red-950/80 p-4 rounded-2xl border border-red-800 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Product Name *"
                value={newZTName}
                onChange={(e) => setNewZTName(e.target.value)}
                className="sm:col-span-2 bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <select
                value={newZTCategory}
                onChange={(e) => setNewZTCategory(e.target.value as any)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              >
                <option value="Dates & Honey">Dates & Honey</option>
                <option value="Ittar & Fragrances">Ittar & Fragrances</option>
                <option value="Quran Pens & Rehal">Quran Pens & Rehal</option>
                <option value="Islamic Books">Islamic Books</option>
                <option value="Modest Wear">Modest Wear</option>
              </select>
              <input
                type="number"
                placeholder="Price PKR"
                value={newZTPrice}
                onChange={(e) => setNewZTPrice(Number(e.target.value))}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold rounded-xl px-3 py-2 flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Product Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price (PKR)</th>
                    <th className="p-3">Rating</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {ztProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-bold text-white">{prod.name}</td>
                      <td className="p-3 text-amber-300">{prod.category}</td>
                      <td className="p-3 font-mono text-emerald-400">Rs. {prod.pricePKR.toLocaleString()}</td>
                      <td className="p-3 text-amber-200">{prod.rating} ★</td>
                      <td className="p-3">
                        <button
                          onClick={() =>
                            setPendingDelete({
                              title: 'Delete ZT Product',
                              message: `Permanently delete "${prod.name}" from ZT Marketplace?`,
                              onConfirm: async () => {
                                await deleteZTProduct(prod.id);
                                showToast('Product deleted.', 'success');
                              },
                            })
                          }
                          className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 14: MARRIAGE BUREAU PROFILES MANAGER */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'matrimonial' && (
          <div className="bg-red-900/60 border border-amber-500/30 rounded-3xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-red-800 pb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-rose-400" />
                  <span>Shaheen Nikah Bureau Profiles ({matrimonialProfiles.length})</span>
                </h2>
                <p className="text-xs text-red-200">Manage verified Muslim matrimonial listings</p>
              </div>
              <button
                onClick={() => handleExport('shaheen-matrimonial-profiles', matrimonialProfiles)}
                className="bg-emerald-700 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newMatProfession.trim()) return;
                await addMatrimonialProfile({
                  id: `mat-${Date.now().toString().slice(-5)}`,
                  code: `SZA-M-${Math.floor(1000 + Math.random() * 9000)}`,
                  gender: newMatGender,
                  age: Number(newMatAge),
                  maritalStatus: 'Single / Unmarried',
                  profession: newMatProfession.trim(),
                  city: newMatCity.trim() || 'Rawalpindi',
                  country: 'Pakistan',
                  qualification: newMatQual.trim() || 'University Graduate',
                  sectSilsila: 'Sunni / Hanafi',
                  verified: true,
                  description: newMatDesc.trim() || 'Practicing Muslim family proposal.',
                  contactPerson: 'Shaheen Bureau Representative',
                });
                setNewMatProfession('');
                setNewMatQual('');
                setNewMatDesc('');
                showToast('New matrimonial proposal added.', 'success');
              }}
              className="grid grid-cols-1 sm:grid-cols-6 gap-3 bg-red-950/80 p-4 rounded-2xl border border-red-800 text-xs"
            >
              <select
                value={newMatGender}
                onChange={(e) => setNewMatGender(e.target.value as any)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              >
                <option value="Male">Male / Groom</option>
                <option value="Female">Female / Bride</option>
              </select>
              <input
                type="number"
                min={18}
                max={75}
                value={newMatAge}
                onChange={(e) => setNewMatAge(Number(e.target.value))}
                placeholder="Age"
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                required
                placeholder="Profession *"
                value={newMatProfession}
                onChange={(e) => setNewMatProfession(e.target.value)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="City"
                value={newMatCity}
                onChange={(e) => setNewMatCity(e.target.value)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="Qualification"
                value={newMatQual}
                onChange={(e) => setNewMatQual(e.target.value)}
                className="bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2"
              />
              <button
                type="submit"
                className="bg-amber-500 hover:bg-amber-400 text-red-950 font-bold rounded-xl px-3 py-2 flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Profile</span>
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-red-950 text-amber-300 uppercase border-b border-red-800">
                  <tr>
                    <th className="p-3">Code</th>
                    <th className="p-3">Gender & Age</th>
                    <th className="p-3">Profession</th>
                    <th className="p-3">City / Country</th>
                    <th className="p-3">Qualification</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-800/80">
                  {matrimonialProfiles.map((prof) => (
                    <tr key={prof.id} className="hover:bg-red-900/80">
                      <td className="p-3 font-mono text-amber-300">{prof.code}</td>
                      <td className="p-3 text-white">{prof.gender} • {prof.age} yrs</td>
                      <td className="p-3 text-emerald-300">{prof.profession}</td>
                      <td className="p-3 text-red-200">{prof.city}, {prof.country}</td>
                      <td className="p-3 text-stone-300">{prof.qualification}</td>
                      <td className="p-3">
                        <button
                          onClick={() =>
                            setPendingDelete({
                              title: 'Delete Nikah Profile',
                              message: `Permanently delete proposal profile ${prof.code}?`,
                              onConfirm: async () => {
                                await deleteMatrimonialProfile(prof.id);
                                showToast('Profile removed.', 'success');
                              },
                            })
                          }
                          className="bg-red-800 hover:bg-red-700 text-red-200 p-1 rounded"
                          title="Delete profile"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 15: COMPLETE BACKUP & RESTORE SYSTEM */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'backups' && (
          <BackupManagerPanel showToast={showToast} exportCSV={handleExport} />
        )}
      </div>

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title={pendingDelete?.title || 'Confirm Delete'}
        message={pendingDelete?.message || ''}
        onConfirm={async () => {
          if (pendingDelete) {
            await pendingDelete.onConfirm();
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
};
