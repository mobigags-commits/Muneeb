import React, { useState } from 'react';
import {
  BookOpen,
  Award,
  Users,
  Globe,
  Sparkles,
  Phone,
  MessageSquare,
  CheckCircle,
  CreditCard,
  ArrowRight,
  Play,
  Heart,
  Star,
  Shield,
  Clock,
  Sun,
  Moon,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  GraduationCap,
  MapPin,
  Calendar,
  FileText,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { MemorialBanner } from '../components/MemorialBanner';
import { AIChatAssistant } from '../components/AIChatAssistant';
import { EasyPaisaPaymentModal } from '../components/EasyPaisaPaymentModal';
import { FacebookGroupWidget } from '../components/FacebookGroupWidget';
import { AcademyLogo } from '../components/AcademyLogo';
import { SafeImage } from '../components/SafeImage';
import { buildWhatsAppUrl } from '../utils/externalLinks';

export const HomePage: React.FC = () => {
  const {
    siteSettings,
    courses,
    teachers,
    branches,
    announcements,
    blogPosts,
    setActivePage,
    setSelectedCourseForEnroll,
  } = useAcademy();

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const homeFaqs = [
    {
      q: 'How does the 3-day free trial Quran class work?',
      a: 'You can register for a 3-day free trial with zero upfront fee or credit card details required. An experienced teacher is matched to your preferred timezone and schedule, allowing you or your child to experience our live 1-on-1 teaching before deciding to enroll.',
    },
    {
      q: 'Who founded Shaheen Al Zaitoon Online Quran Academy and where is it based?',
      a: 'Shaheen Al Zaitoon Online Quran Academy was founded by Muneeb Ur Rehman in Rawalpindi, Punjab, Pakistan, in loving memory of Zaitoon Bibi as Sadaqah Jariyah. We teach students 100% online worldwide across Pakistan, USA, UK, Canada, Australia, UAE, Saudi Arabia, and Europe with 24/7 flexible scheduling.',
    },
    {
      q: 'Are female Quran teachers available for sisters and young girls?',
      a: 'Yes! We have qualified, certified female Qarias and Alimahs dedicated exclusively to teaching sisters, adult women, and young children in a completely private, safe, and respectful environment.',
    },
    {
      q: 'How do students pay monthly tuition fees via EasyPaisa or bank transfer?',
      a: 'Students in Pakistan can send monthly course fees directly via EasyPaisa to 03447956085 (Account Title: Muneeb Ur Rehman) and upload their receipt on our portal for instant confirmation. International students pay conveniently via online bank transfer, Western Union, or remittance channels.',
    },
    {
      q: 'What time zones and class timings do you cater to?',
      a: 'Our teachers operate 24 hours a day, 7 days a week. We schedule customized 1-on-1 sessions matching individual student availability across North America (EST, CST, MST, PST), the United Kingdom (GMT), Europe (CET), the Gulf (GST/AST), Australia (AEST), and Pakistan (PKT).',
    },
    {
      q: 'What Quran and Islamic courses are offered?',
      a: 'We offer personalized 1-on-1 courses in Noorani Qaida for beginners, Online Quran Reading (Nazra), Tajweed Rules, Online Hifz Quran, Quran Classes for Kids, Quran Classes for Ladies, Quran Classes for Adults, Quran Translation, Quran Tafseer, Islamic Studies, Quranic Arabic, and Salah & Daily Duas.',
    },
  ];

  const stats = [
    { label: 'Enrolled Students', value: '5,000+', icon: Users },
    { label: 'Certified Qaris & Alimahs', value: '120+', icon: Award },
    { label: 'Daily Shifts (8h each)', value: '3 Shifts (24/7)', icon: Clock },
    { label: 'Countries Reached', value: '35+', icon: Globe },
  ];

  const whyChooseUs = [
    {
      title: '3 Shifts of 8 Hours Each (24/7)',
      desc: 'Round-the-clock live teaching across 3 non-stop 8-hour shifts (Morning, Evening, Night) matching UK, USA, Gulf & Pakistan.',
      icon: Clock,
    },
    {
      title: '1-on-1 Live Interactive Classes',
      desc: 'Individual focus on every student with personalized pace and flexible timings for UK, USA, Gulf & Pakistan timezones.',
      icon: Users,
    },
    {
      title: 'Certified Qaris & Alimahs',
      desc: 'Expert Male & Female instructors certified in Tajweed, Qira’at Hafs, and Shahadat-ul-Aalamiyyah.',
      icon: Award,
    },
    {
      title: 'Female Qaria Teachers for Ladies',
      desc: '100% private online environment exclusively conducted by qualified female scholars for sisters and daughters.',
      icon: Shield,
    },
    {
      title: 'EasyPaisa Fee Payment Integration',
      desc: 'Transparent, affordable fee structure with direct EasyPaisa payment (03447956085 - Muneeb Ur Rehman).',
      icon: CreditCard,
    },
  ];

  return (
    <div className="bg-red-950 text-white min-h-screen space-y-16 pb-16">
      {/* HERO SECTION - Premium Red Theme */}
      <section className="relative overflow-hidden bg-gradient-to-b from-red-950 via-red-900 to-red-950 pt-10 pb-20 px-4 sm:px-6 lg:px-8 border-b-2 border-amber-500/40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.15),transparent_50%)] pointer-events-none" />
        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-96 h-96 bg-red-800/20 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto space-y-10 relative z-10">
          {/* Top Announcement Bar */}
          {announcements.length > 0 && (
            <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-full px-4 py-1.5 text-xs text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold text-amber-200">{announcements[0].title}</span>
              <button
                onClick={() => setActivePage('admissions')}
                className="underline hover:text-white font-bold ml-1"
              >
                Enroll Now →
              </button>
            </div>
          )}

          {/* Main Hero Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Islamic Bismillah Banner */}
              <div className="text-amber-300 text-2xl sm:text-3xl font-serif tracking-widest font-arabic leading-relaxed">
                بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-serif font-black tracking-tight text-amber-100 leading-tight">
                <span className="text-amber-400 block sm:inline">Shaheen Al Zaitoon</span>{' '}
                <span className="text-white block sm:inline">Online Quran Academy</span>
                <span className="block text-lg sm:text-xl lg:text-2xl font-medium text-amber-200/90 mt-3 font-sans">
                  {siteSettings.heroHeadline || 'Spreading the Light of Holy Quran Worldwide'}
                </span>
              </h1>

              {/* Official Academy Name in Urdu with balanced typography */}
              <div className="font-urdu text-xl sm:text-2xl md:text-3xl text-amber-300 font-bold tracking-wide leading-relaxed">
                شاہین الزیتون آن لائن قرآنی اکیڈمی
              </div>

              <p className="text-base sm:text-xl text-red-100/95 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {siteSettings.heroSubheadline ||
                  'Learn Nazra Quran, Hifz, Tajweed, and Islamic Studies with certified Qaris from Rawalpindi, Pakistan. Dedicated as Sadaqah Jariyah for Zaitoon Bibi.'}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <button
                  onClick={() => setActivePage('admissions')}
                  className="bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 hover:from-amber-300 hover:to-amber-500 text-red-950 font-extrabold text-base px-8 py-4 rounded-xl shadow-2xl border border-amber-200 flex items-center gap-2 transition-all transform hover:scale-105"
                >
                  <Sparkles className="w-5 h-5 text-red-950" />
                  <span>Book Free 3-Day Trial Class</span>
                </button>

                <button
                  onClick={() => setPaymentModalOpen(true)}
                  className="bg-red-900/90 hover:bg-red-800 text-amber-200 font-bold text-base px-6 py-4 rounded-xl border border-amber-500/40 shadow-xl flex items-center gap-2 transition-all"
                >
                  <CreditCard className="w-5 h-5 text-emerald-400" />
                  <span>EasyPaisa Payment Portal</span>
                </button>

                <a
                  href={buildWhatsAppUrl(siteSettings.whatsappNumber)}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base px-6 py-4 rounded-xl shadow-xl flex items-center gap-2 transition-all"
                >
                  <MessageSquare className="w-5 h-5" />
                  <span>WhatsApp {siteSettings.whatsappNumber}</span>
                </a>
              </div>

              {/* Founder & Location Tag */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-sm sm:text-base text-amber-300/95 font-semibold">
                <span className="flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Founder: <strong>{siteSettings.ownerName}</strong></span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>HQ: <strong>{siteSettings.headOfficeCity}, Pakistan</strong></span>
                </span>
              </div>
            </div>

            {/* Right Card Hero Preview Box */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl bg-gradient-to-b from-red-900 via-amber-950 to-red-950 border-2 border-amber-500/60 p-6 sm:p-7 shadow-2xl space-y-6">
                {/* Official Crest Header */}
                <div className="text-center space-y-3 pb-2 border-b border-red-800">
                  <div className="flex justify-center">
                    <AcademyLogo size="2xl" shape="circle" glowEffect={true} />
                  </div>
                  <div>
                    <div className="text-amber-200 font-serif font-black text-xl sm:text-2xl tracking-wide">
                      {siteSettings.academyName}
                    </div>
                    <div className="text-sm sm:text-base text-amber-300 font-urdu mt-0.5">
                      شاہین الزیتون آن لائن قرآن اکیڈمی • راولپنڈی
                    </div>
                    <div className="text-xs sm:text-sm text-emerald-300 font-semibold mt-1">
                      Founder & Owner: {siteSettings.ownerName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-amber-200 font-serif font-bold text-base">
                    Verified Global Institutional Hub
                  </div>
                  <span className="text-xs sm:text-sm bg-emerald-500/20 text-emerald-300 font-bold px-3 py-1 rounded-full border border-emerald-400/30">
                    Admissions Active
                  </span>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="p-3.5 bg-red-950/80 rounded-xl border border-amber-500/30 flex items-center justify-between">
                    <div>
                      <div className="text-amber-300 font-bold text-xs sm:text-sm">EasyPaisa Account Number</div>
                      <div className="text-white font-mono font-bold text-base">{siteSettings.easyPaisaAccountNumber}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-red-300 text-xs">Account Title</div>
                      <div className="text-amber-200 font-serif font-bold text-sm sm:text-base">{siteSettings.easyPaisaAccountTitle}</div>
                    </div>
                  </div>

                  <div className="p-3.5 bg-red-950/80 rounded-xl border border-amber-500/30 space-y-1">
                    <div className="text-amber-300 font-bold flex items-center justify-between text-xs sm:text-sm">
                      <span>Sadaqah Jariyah Dedication</span>
                      <Heart className="w-4 h-4 text-red-400" />
                    </div>
                    <p className="text-red-100 text-xs sm:text-sm font-urdu leading-relaxed">
                      Established in memory of <strong>{siteSettings.motherMemorialName}</strong> ({siteSettings.motherMemorialUrdu}).
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setActivePage('courses')}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-red-950 font-bold py-3.5 rounded-xl shadow text-sm flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Explore All 12+ Courses</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Memorial Banner */}
        <MemorialBanner />

        {/* Live Stats Counter Bar */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {stats.map((s, idx) => {
            const Icon = s.icon;
            return (
              <div
                key={idx}
                className="bg-gradient-to-br from-red-900 to-amber-950 border border-amber-500/30 rounded-2xl p-6 text-center shadow-xl space-y-2 hover:border-amber-400 transition-colors"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center mx-auto border border-amber-400/30">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-2xl sm:text-3xl font-serif font-bold text-amber-200">
                  {s.value}
                </div>
                <div className="text-sm sm:text-base text-red-200 uppercase tracking-wider font-semibold">
                  {s.label}
                </div>
              </div>
            );
          })}
        </section>

        {/* Homepage Facebook Group Community Section */}
        <section className="space-y-6">
          <div className="text-center space-y-2">
            <div className="text-sm uppercase tracking-widest text-[#1877F2] font-extrabold font-serif">
              Official Social Community
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white">
              Join 92,400+ Students & Scholars in Our Facebook Group
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
              Get free daily Tajweed lessons, live Q&A with certified Qaris, and connect with fellow parents and students worldwide.
            </p>
          </div>

          <FacebookGroupWidget variant="banner" />
        </section>

        {/* Featured Courses Section */}
        <section className="space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-red-900 pb-4">
            <div>
              <div className="text-sm uppercase tracking-widest text-amber-400 font-bold font-serif">
                Comprehensive Quranic Curriculum
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
                Featured Quranic & Islamic Courses
              </h2>
            </div>
            <button
              onClick={() => setActivePage('courses')}
              className="text-sm sm:text-base text-amber-300 hover:text-white font-bold flex items-center gap-1.5 transition-colors"
            >
              <span>View All Courses</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses
              .filter((c) => c.isVisible !== false)
              .slice()
              .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999))
              .slice(0, 6)
              .map((course) => (
              <div
                key={course.id}
                className="bg-gradient-to-b from-red-900 to-red-950 border border-amber-500/30 rounded-2xl overflow-hidden shadow-xl hover:border-amber-400 transition-all flex flex-col group"
              >
                <div className="relative h-48 overflow-hidden">
                  <SafeImage
                    src={course.image}
                    fallbackSrc="/images/quran-study-hero.jpg"
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-red-950 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 bg-red-950/90 text-amber-300 text-xs uppercase font-extrabold px-3 py-1 rounded-full border border-amber-500/40">
                    {course.level}
                  </span>
                  {course.customBadge && (
                    <span className="absolute top-3 right-3 bg-emerald-600/95 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                      {course.customBadge}
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 bg-amber-500 text-red-950 text-sm font-bold px-3.5 py-1 rounded-full">
                    Rs. {course.feePKR.toLocaleString()} / mo
                  </span>
                </div>

                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="font-serif font-bold text-xl text-amber-200 group-hover:text-white transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm text-red-100/90 line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <ul className="text-sm text-red-200 space-y-1.5 pt-2 border-t border-red-800">
                    {course.features.slice(0, 3).map((f, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 flex items-center gap-2.5">
                    <button
                      onClick={() => setSelectedCourseForEnroll(course)}
                      className="flex-1 bg-amber-500 hover:bg-amber-400 text-red-950 font-bold py-3 rounded-xl text-sm text-center shadow transition-colors"
                    >
                      Enroll Now
                    </button>
                    <button
                      onClick={() => setActivePage('courses')}
                      className="px-4 py-3 rounded-xl bg-red-900 hover:bg-red-800 text-amber-300 text-sm font-semibold border border-red-700 transition-colors"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why Choose Us Section */}
        <section className="bg-gradient-to-r from-red-900 via-amber-950 to-red-900 border-2 border-amber-500/40 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-sm font-bold uppercase tracking-widest text-amber-400 font-serif">
              Unmatched Quality & Trust
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
              Why Choose Shaheen Al Zaitoon Online Quran Academy?
            </h2>
            <p className="text-sm sm:text-base text-red-100">
              We blend authentic Islamic teaching principles with state-of-the-art digital classrooms.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChooseUs.map((w, idx) => {
              const Icon = w.icon;
              return (
                <div
                  key={idx}
                  className="bg-red-950/80 border border-amber-500/30 rounded-2xl p-6 space-y-3 hover:border-amber-400 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/30">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif font-bold text-lg text-amber-200">{w.title}</h3>
                  <p className="text-sm text-red-100/90 leading-relaxed">{w.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 24/7 ACADEMY OPERATIONS: 3 SHIFTS OF 8 HOURS EACH */}
        <section className="bg-gradient-to-b from-red-900 via-amber-950 to-red-950 border-2 border-amber-500/50 rounded-3xl p-8 sm:p-10 shadow-2xl space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-400/40">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Round-The-Clock Continuous Global Quranic Teaching</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-amber-100">
              اکیڈمی کا تدریسی شیڈول: 8 گھنٹے کی 3 شفٹس (1 گھنٹہ وقفہ)
            </h2>
            <p className="text-xs sm:text-base text-red-100 max-w-2xl mx-auto leading-relaxed">
              شاہین الزیتون اکیڈمی میں <strong>8، 8 گھنٹے کی 3 منظم شفٹوں</strong> کے ذریعے دنیا کے تمام ٹائم زونز کے طلبہ کو تعلیم دی جاتی ہے۔ <strong>ہر شفٹ میں 1 گھنٹہ نماز و طعام کا باقاعدہ وقفہ</strong> شامل ہے (7 گھنٹے تدریس + 1 گھنٹہ بریک)۔
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Shift 1 */}
            <div className="bg-red-950/80 border-2 border-amber-500/40 rounded-2xl p-6 space-y-4 hover:border-amber-400 transition-all flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="bg-amber-500 text-red-950 font-black text-xs px-3 py-1 rounded-full uppercase tracking-wider">
                    شفٹ 1 • 8 گھنٹے
                  </span>
                  <div className="flex items-center gap-1 text-amber-300 text-xs font-bold">
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span>صبح کی شفٹ</span>
                  </div>
                </div>

                <h3 className="font-serif font-bold text-xl text-amber-200">
                  Morning 8-Hour Shift
                </h3>

                <div className="bg-red-900/80 rounded-xl p-3 border border-amber-500/30 space-y-1.5">
                  <div className="text-xs text-amber-300 font-bold flex justify-between">
                    <span>تدریسی اوقات:</span>
                    <span className="font-mono text-white">08:00 AM – 04:00 PM PKT</span>
                  </div>
                  <div className="text-[11px] text-emerald-300 font-bold flex justify-between bg-emerald-950/70 p-1.5 rounded border border-emerald-500/40">
                    <span>1 گھنٹہ وقفہ:</span>
                    <span className="font-mono text-white">01:00 PM – 02:00 PM PKT</span>
                  </div>
                  <div className="text-[10px] text-amber-200">
                    7 گھنٹے تدریس + 1 گھنٹہ نمازِ ظہر و دوپہر کا کھانا
                  </div>
                </div>

                <p className="text-xs text-red-100/90 leading-relaxed">
                  چھوٹے بچوں، ہوم اسکولنگ طلبہ اور خواتین کے لیے پردے کے اہتمام کے ساتھ تجربہ کار قاریہ اساتذہ۔ خلیج و سعودی عرب کے صبح کے اوقات کے عین مطابق۔
                </p>
              </div>

              <div className="pt-3 border-t border-red-800 flex items-center justify-between">
                <span className="text-[11px] text-emerald-300 font-bold">ٹیچر تنخواہ: شروع 50k</span>
                <button
                  onClick={() => setActivePage('admissions')}
                  className="bg-amber-500 hover:bg-amber-400 text-red-950 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  داخلہ لیں →
                </button>
              </div>
            </div>

            {/* Shift 2 */}
            <div className="bg-red-950/80 border-2 border-emerald-500/50 rounded-2xl p-6 space-y-4 hover:border-emerald-400 transition-all flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-2 right-2 bg-emerald-500 text-red-950 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                Most Popular
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="bg-emerald-500 text-red-950 font-black text-xs px-3 py-1 rounded-full uppercase tracking-wider">
                    شفٹ 2 • 8 گھنٹے
                  </span>
                  <div className="flex items-center gap-1 text-emerald-300 text-xs font-bold">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span>شام کی شفٹ</span>
                  </div>
                </div>

                <h3 className="font-serif font-bold text-xl text-emerald-200">
                  Evening 8-Hour Shift
                </h3>

                <div className="bg-red-900/80 rounded-xl p-3 border border-emerald-500/30 space-y-1.5">
                  <div className="text-xs text-emerald-300 font-bold flex justify-between">
                    <span>تدریسی اوقات:</span>
                    <span className="font-mono text-white">04:00 PM – 12:00 AM PKT</span>
                  </div>
                  <div className="text-[11px] text-emerald-300 font-bold flex justify-between bg-emerald-950/70 p-1.5 rounded border border-emerald-500/40">
                    <span>1 گھنٹہ وقفہ:</span>
                    <span className="font-mono text-white">07:30 PM – 08:30 PM PKT</span>
                  </div>
                  <div className="text-[10px] text-amber-200">
                    7 گھنٹے تدریس + 1 گھنٹہ نمازِ مغرب/عشاء و عشائیہ
                  </div>
                </div>

                <p className="text-xs text-red-100/90 leading-relaxed">
                  اسکول کے بعد پاکستانی طلبہ اور برطانیہ و یورپ کے خاندانوں کے لیے سب سے مقبول شفٹ۔ 1-on-1 تجوید، ناظرہ اور حفظ قرآن کی کلاسز۔
                </p>
              </div>

              <div className="pt-3 border-t border-red-800 flex items-center justify-between">
                <span className="text-[11px] text-emerald-300 font-bold">ٹیچر تنخواہ: شروع 50k</span>
                <button
                  onClick={() => setActivePage('admissions')}
                  className="bg-emerald-500 hover:bg-emerald-400 text-red-950 text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  داخلہ لیں →
                </button>
              </div>
            </div>

            {/* Shift 3 */}
            <div className="bg-red-950/80 border-2 border-blue-500/50 rounded-2xl p-6 space-y-4 hover:border-blue-400 transition-all flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="bg-blue-500 text-white font-black text-xs px-3 py-1 rounded-full uppercase tracking-wider">
                    شفٹ 3 • 8 گھنٹے
                  </span>
                  <div className="flex items-center gap-1 text-blue-300 text-xs font-bold">
                    <Moon className="w-4 h-4 text-blue-300" />
                    <span>رات و اوورسیز</span>
                  </div>
                </div>

                <h3 className="font-serif font-bold text-xl text-blue-200">
                  Night / Overseas 8-Hour Shift
                </h3>

                <div className="bg-red-900/80 rounded-xl p-3 border border-blue-400/30 space-y-1.5">
                  <div className="text-xs text-blue-300 font-bold flex justify-between">
                    <span>تدریسی اوقات:</span>
                    <span className="font-mono text-white">12:00 AM – 08:00 AM PKT</span>
                  </div>
                  <div className="text-[11px] text-blue-300 font-bold flex justify-between bg-blue-950/70 p-1.5 rounded border border-blue-400/40">
                    <span>1 گھنٹہ وقفہ:</span>
                    <span className="font-mono text-white">03:30 AM – 04:30 AM PKT</span>
                  </div>
                  <div className="text-[10px] text-amber-200">
                    7 گھنٹے تدریس + 1 گھنٹہ نمازِ تہجد/فجر و آرام
                  </div>
                </div>

                <p className="text-xs text-red-100/90 leading-relaxed">
                  امریکہ (USA)، کینیڈا اور آسٹریلیا میں مقیم مسلم طلبہ کے لیے لائیو رات کی شفٹ۔ روانی سے انگریزی بولنے والے مستند قراء کرام کے ساتھ کلاسز۔
                </p>
              </div>

              <div className="pt-3 border-t border-red-800 flex items-center justify-between">
                <span className="text-[11px] text-emerald-300 font-bold">ٹیچر تنخواہ: شروع 50k</span>
                <button
                  onClick={() => setActivePage('admissions')}
                  className="bg-blue-500 hover:bg-blue-400 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  داخلہ لیں →
                </button>
              </div>
            </div>
          </div>

          <div className="bg-amber-950/80 border border-amber-500/40 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="text-xs text-amber-200">
              <strong className="text-amber-300">اساتذہ کی بھرتی اور تنخواہ:</strong> تمام اساتذہ کو ہر 8 گھنٹے کی شفٹ کے لیے (جس میں 1 گھنٹہ باقاعدہ وقفہ شامل ہے) <strong>شروع میں 50,000 روپے ماہانہ تنخواہ</strong> دی جاتی ہے، جو وقت اور کارکردگی کے ساتھ باقاعدگی سے بڑھتی ہے۔
            </div>
            <button
              onClick={() => setActivePage('teacher-portal')}
              className="bg-amber-500 hover:bg-amber-400 text-red-950 font-black text-xs px-5 py-2.5 rounded-xl whitespace-nowrap shadow cursor-pointer"
            >
              ٹیچرز پورٹل دیکھیں →
            </button>
          </div>
        </section>

        {/* EasyPaisa Fee Payment Highlight Card */}
        <section className="bg-gradient-to-r from-emerald-950 via-red-950 to-emerald-950 border-2 border-emerald-500/60 rounded-3xl p-8 sm:p-10 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs sm:text-sm font-bold uppercase tracking-wider border border-emerald-400/30">
                <CreditCard className="w-4 h-4" />
                <span>Seamless Local & Global Fee Collection</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-200">
                Direct EasyPaisa Fee Payment
              </h2>
              <p className="text-sm sm:text-base text-red-100 leading-relaxed">
                Send course fees directly via EasyPaisa to Founder <strong>{siteSettings.ownerName}</strong> at <strong>{siteSettings.easyPaisaAccountNumber}</strong>. Submit your transaction ID on our automated receipt portal for instant verification and receipt download.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
                <div className="p-3.5 bg-red-950/80 rounded-xl border border-emerald-500/30 space-y-1">
                  <div className="text-emerald-400 font-bold text-xs sm:text-sm">Account Title</div>
                  <div className="text-white font-serif font-bold text-base">{siteSettings.easyPaisaAccountTitle}</div>
                </div>
                <div className="p-3.5 bg-red-950/80 rounded-xl border border-emerald-500/30 space-y-1">
                  <div className="text-emerald-400 font-bold text-xs sm:text-sm">EasyPaisa & WhatsApp</div>
                  <div className="text-amber-200 font-mono font-bold text-base">{siteSettings.easyPaisaAccountNumber}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3.5 justify-center">
              <button
                onClick={() => setPaymentModalOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm sm:text-base px-6 py-4 rounded-xl shadow-xl flex items-center justify-center gap-2 transition-transform hover:scale-105"
              >
                <CreditCard className="w-5 h-5" />
                <span>Submit EasyPaisa Payment Receipt</span>
              </button>

              <button
                onClick={() => setActivePage('fee-payment')}
                className="bg-red-900 hover:bg-red-800 text-amber-200 font-bold text-sm px-6 py-3.5 rounded-xl border border-amber-500/30 text-center transition-colors"
              >
                View Complete Fee Plans & Bank IBAN
              </button>
            </div>
          </div>
        </section>

        {/* Global Presence & Suboffices */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-sm font-bold uppercase tracking-widest text-amber-400 font-serif">
              Global Presence
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
              Rawalpindi Head Office & International Suboffices
            </h2>
            <p className="text-sm sm:text-base text-red-100">
              Serving Quran students across Pakistan, UK, USA, UAE, Canada, Australia and beyond.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {branches.map((b) => (
              <div
                key={b.id}
                className={`p-5 rounded-2xl border transition-all ${
                  b.isHeadquarters
                    ? 'bg-amber-950/90 border-amber-400 shadow-xl'
                    : 'bg-red-900/60 border-red-800 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <MapPin className={`w-5 h-5 ${b.isHeadquarters ? 'text-amber-400' : 'text-red-300'}`} />
                  {b.isHeadquarters && (
                    <span className="bg-amber-500 text-red-950 font-bold text-xs uppercase px-2.5 py-0.5 rounded-full">
                      Headquarters
                    </span>
                  )}
                </div>
                <h3 className="font-serif font-bold text-base text-amber-200">{b.name}</h3>
                <div className="text-sm text-red-200 mt-1">{b.city}, {b.country}</div>
                <div className="text-xs sm:text-sm text-amber-300 font-mono mt-2">{b.phone}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Frequently Asked Questions (AEO & AI Search Readiness) */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-sm font-bold uppercase tracking-widest text-amber-400 font-serif inline-flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span>Answers & Clarifications</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
              Frequently Asked Questions (FAQs)
            </h2>
            <p className="text-sm sm:text-base text-red-200">
              Everything you need to know about our online Quran classes, trial lessons, certified tutors, and flexible fee options.
            </p>
          </div>

          <div className="max-w-3xl mx-auto space-y-3.5">
            {homeFaqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="bg-red-900/60 border border-amber-500/30 rounded-2xl overflow-hidden transition-all duration-200 hover:border-amber-400/50"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full text-left px-6 py-4.5 flex items-center justify-between gap-4 focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <span className="font-serif font-bold text-base sm:text-lg text-amber-100">
                      {faq.q}
                    </span>
                    <span className="text-amber-400 shrink-0">
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-2 text-sm sm:text-base text-red-100 leading-relaxed border-t border-amber-500/20 bg-red-950/40">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="text-center pt-2">
            <button
              onClick={() => setActivePage('faq')}
              className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-amber-300 hover:text-amber-200 hover:underline"
            >
              <span>View all questions and answers on our comprehensive FAQ page</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Academy Support & Advisory Desk Section */}
        <section className="space-y-4">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <div className="text-sm font-bold uppercase tracking-widest text-amber-400 font-serif">
              Interactive Guidance
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
              Interactive Quran Advisory & Support Desk
            </h2>
          </div>
          <AIChatAssistant embedded />
        </section>
      </div>

      {/* EasyPaisa Payment Modal Trigger */}
      <EasyPaisaPaymentModal isOpen={paymentModalOpen} onClose={() => setPaymentModalOpen(false)} />
    </div>
  );
};
