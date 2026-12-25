export type PageId =
  | 'home'
  | 'about'
  | 'courses'
  | 'teachers'
  | 'student-portal'
  | 'parent-portal'
  | 'teacher-portal'
  | 'teachers-portal'
  | 'admissions'
  | 'fee-payment'
  | 'wallet'
  | 'live-classes'
  | 'certificates'
  | 'gallery'
  | 'blog'
  | 'testimonials'
  | 'faq'
  | 'contact'
  | 'careers'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'cookie-policy'
  | 'security-settings'
  | 'donations'
  | 'help-support'
  | 'admin-portal'
  | 'growth-hub'
  | 'zaitoon-traders'
  | 'marriage-bureau'
  | 'ad-manager'
  | 'community'
  | 'google-ecosystem'
  // 2026 Global SEO Master Course & Audience Pages
  | 'online-quran-classes'
  | 'noorani-qaida'
  | 'quran-reading'
  | 'online-tajweed-classes'
  | 'online-hifz-quran-classes'
  | 'quran-translation'
  | 'quran-tafseer'
  | 'quran-classes-for-kids'
  | 'quran-for-beginners'
  | 'quran-classes-for-adults'
  | 'quran-classes-for-ladies'
  | 'online-islamic-studies'
  | 'quranic-arabic'
  | 'salah-and-duas'
  | '404';

export type UserRole = 'guest' | 'student' | 'parent' | 'teacher' | 'admin' | 'owner';

export type Language = 'en' | 'ur' | 'ar';

export type WeeklyClassFrequency = 1 | 2 | 3 | 4 | 5 | 6;

export interface Course {
  id: string;
  title: string;
  titleUrdu?: string;
  titleArabic?: string;
  category: 'qaida' | 'tajweed' | 'hifz' | 'translation' | 'ladies' | 'kids' | 'arabic';
  description: string;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  targetAudience: 'Children' | 'Adults' | 'Ladies' | 'Everyone';
  feePKR: number;
  feeUSD: number;
  image: string;
  features: string[];
  syllabus: string[];
  isVisible?: boolean;
  displayOrder?: number;
  customBadge?: string;
}

export interface Teacher {
  id: string;
  name: string;
  title: string;
  qualification: string;
  experience: string;
  languages: string[];
  specialization: string;
  rating: number;
  reviewsCount: number;
  image: string;
  bio: string;
  availableDays: string[];
  gender: 'male' | 'female';
  monthlySalaryPKR?: number; // Starting Rs. 50,000 PKR for all teachers
  startingSalaryPKR?: number; // Initial fixed Rs. 50,000 PKR
  timeIncrementNote?: string; // Increases over time with tenure & performance
  salaryStatus?: 'Disbursed' | 'Processing' | 'Scheduled on 1st';
  assignedStudentsCount?: number;
  teachingShift?: string; // 8-hour shift: Morning, Evening, or Night
  shiftHours?: number; // 8 hours daily
  paymentMethod?: string;
  accountNumber?: string;
}

export interface AcademyShift {
  id: 'morning' | 'evening' | 'night';
  name: string;
  nameUrdu: string;
  shiftNumber: number; // 1, 2, or 3
  durationHours: number; // 8 hours
  teachingHours: number; // 7 active teaching hours
  breakDurationHours: number; // 1 hour mandatory break for Salah, meal & rest
  breakTimingPKT: string; // e.g. '01:00 PM – 02:00 PM PKT'
  breakDetailsUrdu: string; // e.g. 'نماز ظہر، طعام اور آرام کا 1 گھنٹہ وقفہ'
  timingPKT: string; // e.g. '08:00 AM – 04:00 PM PKT'
  startHourPKT: number;
  endHourPKT: number;
  targetRegions: string[];
  targetRegionsUrdu: string;
  description: string;
  descriptionUrdu: string;
  primaryAudience: string;
  activeTeachersCount: number;
  maxCapacityStudents: number;
  enrolledStudentsCount: number;
  coordinator: string;
}

export interface Branch {
  id: string;
  name: string;
  country: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  manager: string;
  isHeadquarters: boolean;
  activeStudents: number;
}

export interface StudentRecord {
  id: string;
  name: string;
  guardianName: string;
  courseId: string;
  teacherId: string;
  attendanceRate: number;
  progressPercent: number;
  currentPara: number;
  feeStatus: 'Paid' | 'Pending' | 'Overdue';
  lastClassDate: string;
  joinDate: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  isUrgent: boolean;
  targetRole?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  category: string;
  image: string;
  readTime: string;
}

export interface CertificateRecord {
  id: string;
  studentName: string;
  courseName: string;
  issueDate: string;
  verificationCode: string;
  grade: string;
  instructorName: string;
}

export interface PaymentReceipt {
  id: string;
  studentName: string;
  courseTitle: string;
  amountPKR: number;
  amountUSD: number;
  paymentMethod:
    | 'EasyPaisa'
    | 'JazzCash'
    | 'Meezan Bank'
    | 'Bank Alfalah'
    | 'HBL'
    | 'SadaPay'
    | 'NayaPay'
    | 'International Wire'
    | 'Card / Stripe'
    | 'PayPal'
    | 'Remittance (Western Union/MoneyGram)'
    | 'Bank Transfer'
    | 'Other';
  senderAccountOrPhone: string;
  transactionId: string;
  date: string;
  status: 'Approved' | 'Pending Verification' | 'Rejected';
  notes?: string;
  slipImageUrl?: string;
  senderBankOrWallet?: string;
  currency?: 'PKR' | 'USD' | 'GBP' | 'EUR' | 'SAR' | 'AED' | 'CAD' | 'AUD';
}

export interface WalletTransaction {
  id: string;
  type: 'deposit' | 'withdraw';
  userName: string;
  userPhone: string;
  userEmail?: string;
  amountPKR: number;
  method:
    | 'EasyPaisa'
    | 'JazzCash'
    | 'Meezan Bank'
    | 'Bank Alfalah'
    | 'HBL'
    | 'SadaPay'
    | 'NayaPay'
    | 'Raast'
    | 'Bank Transfer'
    | 'Other';
  accountTitle: string;
  accountNumberOrIban: string;
  transactionId?: string; // TID for deposits
  purpose: string;
  status: 'Pending Verification' | 'Approved' | 'Rejected' | 'Processing' | 'Completed';
  date: string;
  notes?: string;
  adminResponse?: string;
}

export interface AdCampaign {
  id: string;
  title: string;
  targetBrand: 'Quran Academy' | 'ZT Traders' | 'Marriage Bureau' | 'Sponsor' | 'Custom User Business';
  placement: 'Header Banner' | 'Sidebar Ad' | 'In-feed Featured' | 'Footer Banner' | 'Facebook Page' | 'Facebook Group' | 'Instagram Feed' | 'WhatsApp Broadcast' | 'Multi-Channel AI';
  imageUrl: string;
  linkUrl: string;
  impressions: number;
  clicks: number;
  leads?: number;
  conversions?: number;
  status: 'Active' | 'Paused' | 'Scheduled' | 'Completed' | 'Draft';
  pkrSpent: number;
  pkrRevenue: number;
  campaignType?: 'Free Social Post' | 'Paid Promotion' | 'Featured Listing';
  budgetPKR?: number;
  adminFeePKR?: number;
  ownerCommissionPKR?: number;
  paymentStatus?: 'Free' | 'Paid via EasyPaisa' | 'Pending Payment' | 'Paid via Card';
  platforms?: string[];
  headline?: string;
  description?: string;
  ctaText?: string;
  targetAudience?: {
    locations: string[];
    ageRange: string;
    interests: string[];
    demographics: string;
  };
  scheduleDate?: string;
  aiOptimizations?: string[];
  createdAt?: string;
}

export interface SocialAccount {
  id: string;
  platform: 'Facebook Page' | 'Facebook Group' | 'Instagram' | 'WhatsApp Channel' | 'Google Ads';
  name: string;
  handleOrId: string;
  followersOrMembers: number;
  isConnected: boolean;
  autoPostEnabled: boolean;
  avatarUrl?: string;
  category?: string;
}

export interface AdPricingPlan {
  id: string;
  name: string;
  pricePKR: number;
  billingCycle: 'Monthly' | 'One-time';
  features: string[];
  monthlyAdLimit: number;
  aiGenerationsLimit: number;
  multiPlatformPosting: boolean;
  isPopular?: boolean;
}

export interface ZTProduct {
  id: string;
  name: string;
  category: 'Dates & Honey' | 'Ittar & Fragrances' | 'Quran Pens & Rehal' | 'Islamic Books' | 'Modest Wear';
  pricePKR: number;
  originalPricePKR?: number;
  image: string;
  description: string;
  inStock: boolean;
  isFeatured?: boolean;
  rating: number;
}

export interface MatrimonialProfile {
  id: string;
  code: string;
  gender: 'Male' | 'Female';
  age: number;
  maritalStatus: 'Single / Unmarried' | 'Divorced' | 'Widowed';
  profession: string;
  city: string;
  country: string;
  qualification: string;
  sectSilsila: string;
  verified: boolean;
  description: string;
  contactPerson: string;
}

export interface ReferralRecord {
  id: string;
  referrerName: string;
  referralCode: string;
  referredUser: string;
  brand: 'Quran Academy' | 'ZT Traders' | 'Marriage Bureau';
  rewardStatus: 'Earned' | 'Claimed' | 'Pending';
  rewardAmountPKR: number;
  date: string;
}

export interface AffiliatePartner {
  id: string;
  name: string;
  websiteOrChannel: string;
  commissionTier: 'Standard 10%' | 'Gold 15%' | 'Platinum 20%';
  totalEarnedPKR: number;
  status: 'Active' | 'Pending Approval';
}

export interface SiteSettings {
  academyName: string;
  ownerName: string;
  headOfficeCity: string;
  headOfficeCountry: string;
  headOfficeAddress: string;
  contactNumber: string;
  whatsappNumber: string;
  emailAddress: string;
  
  // EasyPaisa
  easyPaisaAccountTitle: string;
  easyPaisaAccountNumber: string;
  
  // JazzCash
  jazzCashAccountTitle?: string;
  jazzCashAccountNumber?: string;
  
  // Meezan Bank (Primary)
  bankAccountTitle: string;
  bankAccountNumber: string;
  bankName: string;
  ibanNumber: string;
  swiftCode?: string;
  branchName?: string;
  branchCode?: string;
  
  // Bank Alfalah
  alfalahAccountTitle?: string;
  alfalahAccountNumber?: string;
  alfalahIban?: string;
  
  // HBL
  hblAccountTitle?: string;
  hblAccountNumber?: string;
  hblIban?: string;
  
  // SadaPay & NayaPay
  sadaPayAccountTitle?: string;
  sadaPayNumber?: string;
  sadaPayIban?: string;
  nayaPayId?: string;
  nayaPayNumber?: string;
  
  // Remittance
  remittanceReceiverName?: string;
  remittanceCity?: string;
  remittanceCountry?: string;
  
  // App Download & Installation Token Fee (Received directly by Owner)
  appDownloadFeePKR?: number;
  
  // Teachers Faculty Salary Standards (Guaranteed Minimum Rs. 50,000 PKR / month)
  minimumTeacherSalaryPKR?: number;
  
  motherMemorialName: string;
  motherMemorialUrdu: string;
  heroHeadline: string;
  heroSubheadline: string;
  noticeBannerText: string;
  facebookGroupUrl: string;
  facebookGroupName: string;
  facebookGroupDescription: string;
  facebookGroupMembers: number;
  facebookGroupCoverImage: string;
}

export interface WebsiteAuditChecklist {
  domainConnected: boolean;
  httpsActive: boolean;
  adSenseTechnicalReady: boolean;
  publisherIdReady: boolean;
  adsTxtReady: boolean;
  verificationReady: boolean;
  responsiveAdPlacementsReady: boolean;
  googleAdsTrackingReady: boolean;
  seoStructureChecked: boolean;
  privacyTermsCookiesChecked: boolean;
  mobileResponsivenessChecked: boolean;
  performanceChecked: boolean;
  securityChecked: boolean;
  deploymentChecked: boolean;
}

export interface AdSlotConfig {
  slotId: string;
  name: string;
  nameUrdu: string;
  format: 'responsive' | 'horizontal-banner' | 'in-article' | 'in-feed' | 'sidebar';
  dimensions: string;
  accidentalClickProtected: boolean;
  labeledAdvertisement: boolean;
  recommendedPosition: string;
}

export interface GoogleAdsConversionGoal {
  name: string;
  category: 'Lead' | 'Contact' | 'Purchase' | 'Engagement';
  eventName: string;
  sendTo: string; // e.g. AW-XXXXXXXXXX/YYYYYYYYYYYYYY
  status: 'Active' | 'Ready for Setup';
  trigger: string;
}

export interface GoogleEcosystemWebsite {
  id: number;
  domainPlaceholder: string; // e.g. "[DOMAIN 1]"
  activeDomain: string; // e.g. "shaheenedu.com" or "muneeb-lime.vercel.app"
  siteName: string;
  siteNameUrdu: string;
  tagline: string;
  category: string;
  description: string;
  publisherId: string; // ca-pub-XXXXXXXXXXXXXXXX
  googleTagId: string; // AW-XXXXXXXXXX or G-XXXXXXXXXX
  adsTxtContent: string;
  verificationMetaTag: string;
  adsEnabled: boolean;
  adSenseStatus: 'Ready for Review' | 'Configured' | 'Approved' | 'Pending Verification';
  googleAdsStatus: 'Active Tracking' | 'Configured' | 'Not Required';
  adSlots: AdSlotConfig[];
  conversionGoals: GoogleAdsConversionGoal[];
  checklist: WebsiteAuditChecklist;
  missingRequirements: string[];
  requiredGoogleAction: string;
  requiredAIStudioAction: string;
  deploymentStatus: 'Deployed & Active' | 'DNS Ready' | 'Verified';
}

export interface TeacherApplication {
  id: string;
  applicantName: string;
  fullName?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  cnic?: string;
  qualification: string;
  sanadMadrasa?: string;
  hifzDetails?: string;
  tajweedCertification?: string;
  secularEducation?: string;
  experienceYears?: number | string;
  gender: 'Male' | 'Female';
  city: string;
  address?: string;
  bio?: string;
  status: 'Pending Review' | 'Audition Scheduled' | 'Accepted' | 'Rejected';
  date: string;
  appliedDate?: string;

  // Minimum Rs. 50,000 Salary & Financial Details
  expectedSalaryPKR: number; // Minimum 50,000 PKR
  approvedSalaryPKR?: number;
  teacherSalaryGrade?: 'Grade 1 (Rs. 50,000 Entry)' | 'Grade 2 (Rs. 65,000 Senior)' | 'Grade 3 (Rs. 85,000+ Master)';
  paymentMethod?: 'EasyPaisa' | 'JazzCash' | 'Bank Transfer';
  accountTitle?: string;
  accountNumber?: string;
  bankName?: string;

  // Teaching Preferences & Setup
  specializationCourses?: string[];
  studentAudiencePreference?: 'Kids & Boys' | 'Ladies & Sisters Only' | 'Adults & General' | 'Any';
  teachingShift?: string;
  weeklyHoursAvailable?: string;
  deviceType?: string;
  internetConnection?: string;
  demoRecitationAudioUrl?: string;
  salaryAgreementAgreed?: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  subject?: string;
  message: string;
  date: string;
  status: 'Unread' | 'Replied';
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  date: string;
}

export interface DonationRecord {
  id: string;
  donorName: string;
  amountPKR: number;
  amountUSD: number;
  paymentMethod: string;
  transactionId: string;
  purpose?: string;
  date: string;
  status: 'Approved' | 'Pending Verification';
}

export interface AdminSession {
  token: string;
  adminName: string;
  email: string;
  role: 'owner' | 'admin';
  expiresAt: string;
}

export interface AcademyDataPayload {
  siteSettings: SiteSettings;
  courses: Course[];
  teachers: Teacher[];
  branches: Branch[];
  students: StudentRecord[];
  payments: PaymentReceipt[];
  announcements: Announcement[];
  blogPosts: BlogPost[];
  certificates: CertificateRecord[];
  ztProducts: ZTProduct[];
  matrimonialProfiles: MatrimonialProfile[];
  adCampaigns: AdCampaign[];
  referrals: ReferralRecord[];
  affiliatePartners: AffiliatePartner[];
  socialAccounts: SocialAccount[];
  applications: TeacherApplication[];
  contactMessages: ContactMessage[];
  donations: DonationRecord[];
  subscribers: NewsletterSubscriber[];
  walletTransactions: WalletTransaction[];
  lastUpdated: string;
}

export type BackupType = 'manual' | 'auto' | 'pre-restore' | 'pre-reset' | 'uploaded';

export interface BackupClientPreferences {
  theme?: 'dark' | 'light';
  language?: Language;
  cookieConsent?: string | null;
  customCoursePlan?: {
    courseIds: string[];
    preferredShift: string;
    customNotes: string;
  } | null;
  securityPrefs?: {
    twoFactorEnabled: boolean;
    localLockConfigured: boolean;
    updatedAt?: string;
  } | null;
  appFeePaid?: boolean;
}

export interface BackupCounts {
  courses: number;
  teachers: number;
  branches: number;
  students: number;
  payments: number;
  announcements: number;
  blogPosts: number;
  certificates: number;
  ztProducts: number;
  matrimonialProfiles: number;
  adCampaigns: number;
  referrals: number;
  affiliatePartners: number;
  socialAccounts: number;
  applications: number;
  contactMessages: number;
  donations: number;
  subscribers: number;
  walletTransactions: number;
}

export interface BackupMetadata {
  id: string;
  filename: string;
  label: string;
  type: BackupType;
  version: string;
  createdAt: string;
  createdBy: string;
  checksum: string;
  checksumVerified?: boolean;
  sizeBytes: number;
  totalRecords: number;
  counts: BackupCounts;
  hasClientPreferences: boolean;
}

export interface BackupStats {
  totalBackups: number;
  totalSizeBytes: number;
  latestBackupAt: string | null;
  latestAutoBackupAt: string | null;
  maxRetentionCount: number;
  autoBackupIntervalHours: number;
  currentCounts: BackupCounts;
  currentTotalRecords: number;
}

export interface BackupEnvelope {
  format: 'shaheen-al-zaitoon-full-backup';
  version: string;
  backupId: string;
  label: string;
  type: BackupType;
  createdAt: string;
  createdBy: string;
  checksum: string;
  counts: BackupCounts;
  totalRecords: number;
  data: AcademyDataPayload;
  clientPreferences?: BackupClientPreferences;
}

