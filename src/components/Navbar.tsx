import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Phone,
  MessageSquare,
  Globe,
  Search,
  UserCheck,
  CreditCard,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  Award,
  GraduationCap,
  Heart,
  HelpCircle,
  FileText,
  Shield,
  Briefcase,
  MapPin,
  Calendar,
  Image as ImageIcon,
  ShoppingBag,
  TrendingUp,
  Layers,
  Megaphone,
  Facebook,
  Users,
  Wallet,
  Sun,
  Moon,
  AlertTriangle,
  Cookie,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { PageId, UserRole } from '../types';
import { MemorialBanner } from './MemorialBanner';
import { EcosystemBar } from './EcosystemBar';
import { AcademyLogo } from './AcademyLogo';
import { PWAInstallButton } from './PWAInstallButton';

import { buildWhatsAppUrl } from '../utils/externalLinks';

export const Navbar: React.FC = () => {
  const {
    activePage,
    setActivePage,
    language,
    setLanguage,
    role,
    setRole,
    theme,
    toggleTheme,
    siteSettings,
    courses,
    searchQuery,
    setSearchQuery,
  } = useAcademy();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pagesMenuOpen, setPagesMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const pagesDropdownRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (pagesDropdownRef.current && !pagesDropdownRef.current.contains(event.target as Node)) {
        setPagesMenuOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPagesMenuOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const mainNavItems: { id: PageId; label: string; labelUrdu?: string; icon: any }[] = [
    { id: 'home', label: 'Home', labelUrdu: 'صفحہ اول', icon: BookOpen },
    { id: 'courses', label: 'Courses', labelUrdu: 'کورسز', icon: GraduationCap },
    { id: 'community', label: 'FB Community', labelUrdu: 'فیس بک کمیونٹی', icon: Facebook },
    { id: 'zaitoon-traders', label: 'ZT Store', labelUrdu: 'زیطون ٹریڈرز', icon: ShoppingBag },
    { id: 'marriage-bureau', label: 'Marriage Bureau', labelUrdu: 'رشتہ بیورو', icon: Heart },
    { id: 'growth-hub', label: 'Growth Hub', labelUrdu: 'گروتھ پورٹل', icon: TrendingUp },
    { id: 'teacher-portal', label: 'Teachers Portal', labelUrdu: 'اساتذہ پورٹل (شروع 50k)', icon: Award },
    { id: 'fee-payment', label: 'Fee & EasyPaisa', labelUrdu: 'فیس و ایزی پیسہ', icon: CreditCard },
    { id: 'wallet', label: 'Deposit & Withdraw', labelUrdu: 'ڈپازٹ و ودڈرا', icon: Wallet },
  ];

  const allPageLinks: { id: PageId; label: string; group: string; icon: any }[] = [
    { id: 'home', label: '1. Home Page', group: 'Core', icon: BookOpen },
    { id: 'online-quran-classes', label: 'Online Quran Classes (General)', group: 'Quran Programs', icon: GraduationCap },
    { id: 'noorani-qaida', label: 'Learn Noorani Qaida Online', group: 'Quran Programs', icon: BookOpen },
    { id: 'quran-reading', label: 'Learn Quran Reading (Nazra)', group: 'Quran Programs', icon: BookOpen },
    { id: 'online-tajweed-classes', label: 'Online Tajweed Classes', group: 'Quran Programs', icon: Award },
    { id: 'online-hifz-quran-classes', label: 'Online Hifz Quran Classes', group: 'Quran Programs', icon: Award },
    { id: 'quran-classes-for-kids', label: 'Quran Classes for Kids', group: 'Quran Programs', icon: Users },
    { id: 'quran-classes-for-ladies', label: 'Quran Classes for Ladies (Female Teachers)', group: 'Quran Programs', icon: Heart },
    { id: 'quran-for-beginners', label: 'Quran for Adult Beginners', group: 'Quran Programs', icon: BookOpen },
    { id: 'quran-classes-for-adults', label: 'Quran Classes for Adults & Professionals', group: 'Quran Programs', icon: GraduationCap },
    { id: 'quran-translation', label: 'Quran Translation Course', group: 'Quran Programs', icon: FileText },
    { id: 'quran-tafseer', label: 'Quran Tafseer Course', group: 'Quran Programs', icon: BookOpen },
    { id: 'online-islamic-studies', label: 'Online Islamic Studies', group: 'Quran Programs', icon: GraduationCap },
    { id: 'quranic-arabic', label: 'Quranic Arabic & Grammar', group: 'Quran Programs', icon: Layers },
    { id: 'salah-and-duas', label: 'Salah & Daily Masnoon Duas', group: 'Quran Programs', icon: Heart },
    { id: 'community', label: '2. Facebook Group & Community', group: 'Community', icon: Facebook },
    { id: 'about', label: '3. About Academy & Founder', group: 'Core', icon: Heart },
    { id: 'courses', label: '4. All Courses Catalog', group: 'Academic', icon: GraduationCap },
    { id: 'teachers', label: '5. Qualified Teachers & Qaris', group: 'Academic', icon: Award },
    { id: 'zaitoon-traders', label: '6. ZT (Zaitoon Traders)', group: 'Ecosystem', icon: ShoppingBag },
    { id: 'marriage-bureau', label: '7. Shaheen Marriage Bureau', group: 'Ecosystem', icon: Heart },
    { id: 'growth-hub', label: '8. Growth & Earning Hub', group: 'Monetization', icon: TrendingUp },
    { id: 'google-ecosystem', label: '9. Google AdSense & 9-Sites Hub', group: 'Monetization', icon: Globe },
    { id: 'ad-manager', label: '10. AI Ad Studio & Social Hub', group: 'Monetization', icon: Megaphone },
    { id: 'teacher-portal', label: '★ Teachers Portal (اساتذہ پورٹل • شروع میں 50,000 + وقت کے ساتھ اضافہ)', group: 'Portals', icon: Award },
    { id: 'student-portal', label: '11. Student Portal', group: 'Portals', icon: UserCheck },
    { id: 'parent-portal', label: '12. Parent Portal', group: 'Portals', icon: Shield },
    { id: 'admissions', label: '13. Online Admissions & Free Trial', group: 'Academic', icon: FileText },
    { id: 'fee-payment', label: '14. Fee & EasyPaisa (03447956085)', group: 'Finance', icon: CreditCard },
    { id: 'wallet', label: '15. Wallet: Deposit & Withdraw (ڈپازٹ و ودڈرا)', group: 'Finance', icon: Wallet },
    { id: 'live-classes', label: '16. Live Classes Studio', group: 'Academic', icon: Calendar },
    { id: 'certificates', label: '17. Certificates Verification', group: 'Academic', icon: Award },
    { id: 'gallery', label: '18. Photo & Video Gallery', group: 'Media', icon: ImageIcon },
    { id: 'blog', label: '19. Islamic Articles & Blog', group: 'Media', icon: FileText },
    { id: 'testimonials', label: '20. Student Testimonials', group: 'Social', icon: Sparkles },
    { id: 'faq', label: '21. Frequently Asked Questions', group: 'Support', icon: HelpCircle },
    { id: 'contact', label: '22. Contact Us (Rawalpindi HQ)', group: 'Support', icon: MapPin },
    { id: 'careers', label: '23. Teacher Careers Application', group: 'Support', icon: Briefcase },
    { id: 'privacy', label: '24. Privacy Policy', group: 'Legal', icon: Shield },
    { id: 'terms', label: '25. Terms & Conditions', group: 'Legal', icon: FileText },
    { id: 'disclaimer', label: '26. Legal & Educational Disclaimer', group: 'Legal', icon: AlertTriangle },
    { id: 'cookie-policy', label: '27. Cookie Policy & Preferences', group: 'Legal', icon: Cookie },
    { id: 'security-settings', label: '28. Security & Account Settings', group: 'Portals', icon: Shield },
    { id: 'donations', label: '29. Sadaqah Jariyah & Donations', group: 'Finance', icon: Heart },
    { id: 'help-support', label: '30. Help Desk & Support Desk', group: 'Support', icon: MessageSquare },
    { id: 'admin-portal', label: '★ Super Admin & Owner CMS', group: 'Management', icon: Sparkles },
  ];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pageMatches = allPageLinks
      .filter((p) => p.label.toLowerCase().includes(q) || p.group.toLowerCase().includes(q))
      .slice(0, 6)
      .map((p) => ({
        key: `page-${p.id}`,
        title: p.label.replace(/^\d+\.\s*/, ''),
        subtitle: `${p.group} Page`,
        pageId: p.id,
      }));
    const courseMatches = courses
      .filter(
        (c) =>
          c.isVisible !== false &&
          (c.title.toLowerCase().includes(q) ||
            c.category.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q))
      )
      .slice(0, 4)
      .map((c) => ({
        key: `course-${c.id}`,
        title: c.title,
        subtitle: `Course • Rs. ${c.feePKR.toLocaleString()}/mo`,
        pageId: 'courses' as PageId,
      }));
    return [...courseMatches, ...pageMatches].slice(0, 8);
  }, [searchQuery, courses]);

  return (
    <header className="sticky top-0 z-50 shadow-2xl">
      {/* Ecosystem Top Switcher Bar */}
      <EcosystemBar />

      {/* Top Memorial Ribbon */}
      <MemorialBanner compact />

      {/* Contact & Quick Info Header */}
      <div className="bg-red-950 text-red-100 py-2 px-4 text-xs sm:text-sm border-b border-red-900">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <MapPin className="w-4 h-4" />
              <span>HQ: {siteSettings.headOfficeCity}, Pakistan</span>
            </span>
            <span className="hidden sm:inline text-red-400">•</span>
            <a
              href={`tel:${siteSettings.contactNumber}`}
              className="flex items-center gap-1.5 hover:text-white transition-colors font-medium"
            >
              <Phone className="w-4 h-4 text-emerald-400" />
              <span>Call: {siteSettings.contactNumber}</span>
            </a>
            <span className="hidden sm:inline text-red-400">•</span>
            <a
              href={buildWhatsAppUrl(siteSettings.whatsappNumber)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-emerald-300 font-bold hover:text-emerald-200 transition-colors"
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>WhatsApp: {siteSettings.whatsappNumber}</span>
            </a>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 bg-red-900/80 px-2.5 py-1 rounded text-xs font-semibold border border-red-800">
              <Globe className="w-3.5 h-3.5 text-amber-300" />
              <button
                onClick={() => setLanguage('en')}
                className={`px-1.5 py-0.5 rounded ${language === 'en' ? 'bg-amber-500 text-red-950 font-bold' : 'hover:text-amber-200'}`}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('ur')}
                className={`px-1.5 py-0.5 rounded font-urdu ${language === 'ur' ? 'bg-amber-500 text-red-950 font-bold' : 'hover:text-amber-200'}`}
              >
                اردو
              </button>
              <button
                onClick={() => setLanguage('ar')}
                className={`px-1.5 py-0.5 rounded font-arabic ${language === 'ar' ? 'bg-amber-500 text-red-950 font-bold' : 'hover:text-amber-200'}`}
              >
                عربي
              </button>
            </div>

            {/* Dark / Light Mode Switcher */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 bg-red-900/80 hover:bg-red-800 text-amber-200 border border-red-800 rounded px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label="Toggle Dark and Light Mode"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {/* Quick Role Switcher */}
            <div className="flex items-center gap-1.5 text-xs sm:text-sm">
              <span className="text-red-300 hidden md:inline font-medium">View as:</span>
              <select
                value={role}
                onChange={(e) => {
                  const newRole = e.target.value as UserRole;
                  setRole(newRole);
                  if (newRole === 'teacher') setActivePage('teacher-portal');
                  else if (newRole === 'student') setActivePage('student-portal');
                  else if (newRole === 'parent') setActivePage('parent-portal');
                  else if (newRole === 'admin') setActivePage('admin-portal');
                }}
                className="bg-red-900 text-amber-200 border border-red-800 rounded px-2 py-1 text-xs sm:text-sm focus:outline-none font-semibold cursor-pointer"
              >
                <option value="guest">Guest</option>
                <option value="student">Student</option>
                <option value="parent">Parent</option>
                <option value="teacher">Teacher (پورٹل)</option>
                <option value="admin">Admin Panel</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <nav className="bg-red-900 text-white border-b-2 border-amber-500/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo & Brand Title - Guaranteed 100% visible, never shrinking */}
            <div
              onClick={() => setActivePage('home')}
              className="flex items-center gap-2.5 sm:gap-3 cursor-pointer shrink-0 py-1 group select-none"
            >
              <AcademyLogo size="md" showText={false} />
              <div className="flex flex-col justify-center shrink-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-amber-200 group-hover:text-white font-serif font-black text-base sm:text-lg md:text-xl lg:text-2xl tracking-tight leading-tight whitespace-nowrap transition-colors drop-shadow-sm">
                    Shaheen Al Zaitoon
                  </span>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-400 text-red-950 uppercase tracking-wider shadow-sm shrink-0">
                    HQ
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[11px] sm:text-xs md:text-sm font-semibold text-amber-300/90 whitespace-nowrap leading-tight">
                  <span>{language === 'ur' ? 'آن لائن قرآنی اکیڈمی' : 'Online Quran Academy'}</span>
                  <span className="text-emerald-400 font-bold hidden md:inline">• شاہین الزیتون</span>
                </div>
              </div>
            </div>

            {/* Search Bar (Desktop) */}
            <div ref={searchContainerRef} className="hidden xl:flex items-center relative max-w-xs w-full shrink ml-2">
              <input
                type="text"
                placeholder="Search courses, Qaris, fees..."
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchResults.length > 0) {
                    e.preventDefault();
                    setActivePage(searchResults[0].pageId);
                    setSearchQuery('');
                    setSearchFocused(false);
                  }
                }}
                className="w-full bg-red-950/80 text-amber-100 placeholder-red-300/70 pl-9 pr-8 py-2 rounded-full text-sm border border-red-700/80 focus:outline-none focus:border-amber-400"
              />
              <Search className="w-4 h-4 text-amber-400 absolute left-3 top-2.5" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-2.5 text-red-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 top-12 w-80 bg-red-950 border-2 border-amber-500/50 rounded-xl shadow-2xl p-2 z-50 max-h-80 overflow-y-auto">
                  {searchResults.length > 0 ? (
                    searchResults.map((res) => (
                      <button
                        key={res.key}
                        type="button"
                        onClick={() => {
                          setActivePage(res.pageId);
                          setSearchQuery('');
                          setSearchFocused(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-red-900 transition-colors flex flex-col"
                      >
                        <span className="text-xs font-bold text-amber-200">{res.title}</span>
                        <span className="text-[11px] text-red-300">{res.subtitle}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-red-200">
                      No matching pages or courses for "{searchQuery}".
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Nav Menu Items (Desktop) */}
            <div className="hidden md:flex items-center space-x-1 lg:space-x-2">
              {mainNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActivePage(item.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-amber-500 text-red-950 font-bold shadow-md'
                        : 'text-red-100 hover:bg-red-800 hover:text-amber-200'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-red-950' : 'text-amber-400'}`} />
                    <span>{language === 'ur' && item.labelUrdu ? item.labelUrdu : item.label}</span>
                  </button>
                );
              })}

              {/* All Pages Mega Selector Dropdown */}
              <div ref={pagesDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setPagesMenuOpen(!pagesMenuOpen)}
                  aria-expanded={pagesMenuOpen}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold transition-all ${
                    pagesMenuOpen
                      ? 'bg-amber-400 text-red-950'
                      : 'bg-red-950 text-amber-300 border border-amber-500/40 hover:bg-red-800'
                  }`}
                >
                  <Layers className="w-4 h-4 text-amber-300" />
                  <span>All Pages</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${pagesMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {pagesMenuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-88 bg-red-950 border-2 border-amber-500/50 rounded-xl shadow-2xl p-3 z-50 max-h-[80vh] overflow-y-auto"
                  >
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-300 px-2 py-1.5 mb-2 border-b border-red-800 flex items-center justify-between">
                      <span>Academy Directory</span>
                      <span className="text-xs text-red-300 font-semibold">{allPageLinks.length} Pages</span>
                    </div>

                    <div className="grid grid-cols-1 gap-1">
                      {allPageLinks.map((p) => {
                        const Icon = p.icon;
                        const isCurrent = activePage === p.id;
                        return (
                          <button
                            key={p.id}
                            onClick={() => {
                              setActivePage(p.id);
                              setPagesMenuOpen(false);
                            }}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left w-full transition-colors ${
                              isCurrent
                                ? 'bg-amber-500 text-red-950 font-bold'
                                : 'text-red-100 hover:bg-red-900 hover:text-amber-200'
                            }`}
                          >
                            <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="truncate">{p.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Action Button */}
            <div className="hidden lg:flex items-center gap-2.5">
              <PWAInstallButton variant="navbar" />
              <button
                onClick={() => setActivePage('admissions')}
                className="bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-500 text-red-950 font-extrabold text-sm px-5 py-2.5 rounded-xl shadow-lg border border-amber-200 flex items-center gap-2 transition-all transform hover:scale-105"
              >
                <Sparkles className="w-4 h-4 text-red-950" />
                <span>Apply / Free Trial</span>
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="flex md:hidden items-center gap-2 shrink-0">
              <button
                onClick={() => setActivePage('admissions')}
                className="bg-amber-400 hover:bg-amber-300 text-red-950 font-bold text-xs sm:text-sm px-2.5 sm:px-3 py-1.5 rounded-lg whitespace-nowrap shadow-md transition-colors"
              >
                Free Trial
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-1.5 sm:p-2 rounded-lg text-amber-300 hover:bg-red-800 transition-colors"
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu slideout */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-red-950 border-t border-red-800 px-4 pt-3 pb-6 space-y-3">
            <div className="pt-1">
              <PWAInstallButton variant="mobile" />
            </div>

            <div className="relative">
              <input
                type="text"
                placeholder="Search Academy pages & courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchResults.length > 0) {
                    e.preventDefault();
                    setActivePage(searchResults[0].pageId);
                    setSearchQuery('');
                    setMobileMenuOpen(false);
                  }
                }}
                className="w-full bg-red-900 text-amber-100 placeholder-red-300/60 pl-3.5 pr-9 py-2.5 rounded-lg text-sm border border-red-700"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear mobile search"
                  className="absolute right-3 top-3 text-red-200 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {searchQuery.trim().length > 0 && (
              <div className="bg-red-900/90 border border-amber-500/40 rounded-lg p-2 space-y-1">
                {searchResults.length > 0 ? (
                  searchResults.map((res) => (
                    <button
                      key={`mob-${res.key}`}
                      type="button"
                      onClick={() => {
                        setActivePage(res.pageId);
                        setSearchQuery('');
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-red-800 flex flex-col"
                    >
                      <span className="text-xs font-bold text-amber-200">{res.title}</span>
                      <span className="text-[11px] text-red-200">{res.subtitle}</span>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-1.5 text-xs text-red-200">No matches found.</div>
                )}
              </div>
            )}

            <div className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-2">
              Page Navigator
            </div>

            <div className="grid grid-cols-1 gap-1 max-h-80 overflow-y-auto pr-1">
              {allPageLinks.map((p) => {
                const Icon = p.icon;
                const isCurrent = activePage === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActivePage(p.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-left w-full ${
                      isCurrent ? 'bg-amber-500 text-red-950 font-bold' : 'text-red-100 hover:bg-red-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
