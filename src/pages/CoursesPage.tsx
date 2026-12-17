import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  GraduationCap,
  Filter,
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  Plus,
  Check,
  ArrowUp,
  ArrowDown,
  Trash2,
  Send,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';
import { SafeImage } from '../components/SafeImage';
import { Course } from '../types';
import { buildWhatsAppUrl, openExternalUrl } from '../utils/externalLinks';
import {
  WeeklyClassFrequency,
  WEEKLY_CLASS_PLANS,
  calculateWeeklyFee,
  getAllWeeklyPlansForCourse,
} from '../utils/weeklyPlanPricing';

const CUSTOM_PLAN_STORAGE_KEY = 'sza_custom_course_plan_v1';

interface CustomCoursePlanState {
  courseIds: string[];
  preferredShift: string;
  customNotes: string;
}

const DEFAULT_CUSTOM_PLAN: CustomCoursePlanState = {
  courseIds: [],
  preferredShift: 'Morning Shift (08:00 AM – 04:00 PM PKT)',
  customNotes: '',
};

export const CoursesPage: React.FC = () => {
  const {
    courses,
    setSelectedCourseForEnroll,
    adminSession,
    setActivePage,
    siteSettings,
    shifts,
  } = useAcademy();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAudience, setSelectedAudience] = useState<string>('all');
  const [showOnlySelected, setShowOnlySelected] = useState<boolean>(false);
  const [selectedFrequency, setSelectedFrequency] = useState<WeeklyClassFrequency>(5);
  const [expandedCoursePlanId, setExpandedCoursePlanId] = useState<string | null>(null);

  const [customPlan, setCustomPlan] = useState<CustomCoursePlanState>(() => {
    if (typeof window === 'undefined') return DEFAULT_CUSTOM_PLAN;
    try {
      const raw = window.localStorage.getItem(CUSTOM_PLAN_STORAGE_KEY);
      if (!raw) return DEFAULT_CUSTOM_PLAN;
      const parsed = JSON.parse(raw);
      return {
        courseIds: Array.isArray(parsed.courseIds) ? parsed.courseIds.filter((x: unknown) => typeof x === 'string') : [],
        preferredShift: typeof parsed.preferredShift === 'string' && parsed.preferredShift
          ? parsed.preferredShift
          : DEFAULT_CUSTOM_PLAN.preferredShift,
        customNotes: typeof parsed.customNotes === 'string' ? parsed.customNotes : '',
      };
    } catch {
      return DEFAULT_CUSTOM_PLAN;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CUSTOM_PLAN_STORAGE_KEY, JSON.stringify(customPlan));
    } catch {
      // Ignore storage quota errors
    }
  }, [customPlan]);

  const visibleCourses = useMemo(
    () =>
      courses
        .filter((c) => c.isVisible !== false)
        .slice()
        .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999)),
    [courses]
  );

  const selectedPlanCourses = useMemo(
    () =>
      customPlan.courseIds
        .map((id) => visibleCourses.find((c) => c.id === id))
        .filter((c): c is Course => Boolean(c)),
    [customPlan.courseIds, visibleCourses]
  );

  const filteredCourses = useMemo(
    () =>
      visibleCourses.filter((c) => {
        const matchCat = selectedCategory === 'all' || c.category === selectedCategory;
        const matchAud = selectedAudience === 'all' || c.targetAudience === selectedAudience;
        const matchSelected = !showOnlySelected || customPlan.courseIds.includes(c.id);
        return matchCat && matchAud && matchSelected;
      }),
    [visibleCourses, selectedCategory, selectedAudience, showOnlySelected, customPlan.courseIds]
  );

  const toggleCourseInPlan = (courseId: string) => {
    setCustomPlan((prev) => {
      const exists = prev.courseIds.includes(courseId);
      return {
        ...prev,
        courseIds: exists ? prev.courseIds.filter((id) => id !== courseId) : [...prev.courseIds, courseId],
      };
    });
  };

  const moveSelectedCourse = (index: number, direction: -1 | 1) => {
    setCustomPlan((prev) => {
      const visibleIds = prev.courseIds.filter((id) => visibleCourses.some((c) => c.id === id));
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= visibleIds.length) return prev;
      const [moved] = visibleIds.splice(index, 1);
      visibleIds.splice(targetIndex, 0, moved);
      return { ...prev, courseIds: visibleIds };
    });
  };

  const totalBasePKR = selectedPlanCourses.reduce((sum, c) => sum + c.feePKR, 0);
  const totalBaseUSD = selectedPlanCourses.reduce((sum, c) => sum + c.feeUSD, 0);
  const combinedWeeklyFee = calculateWeeklyFee(totalBasePKR, totalBaseUSD, selectedFrequency);

  const handleEnrollCustomPlan = () => {
    if (!selectedPlanCourses.length) return;
    const customBundleCourse: Course = {
      id: `custom-plan-${selectedPlanCourses.map((c) => c.id).join('-')}`,
      title:
        selectedPlanCourses.length === 1
          ? selectedPlanCourses[0].title
          : `Custom Course Plan (${selectedPlanCourses.length} Courses): ${selectedPlanCourses
              .map((c) => c.title)
              .join(' + ')}`,
      category: selectedPlanCourses[0].category,
      description: `Student custom plan (${selectedFrequency} classes/wk, ${customPlan.preferredShift})${
        customPlan.customNotes.trim() ? ` — Notes: ${customPlan.customNotes.trim()}` : ''
      }`,
      duration: 'Flexible / Custom Schedule',
      level: 'All Levels',
      targetAudience: 'Everyone',
      feePKR: totalBasePKR,
      feeUSD: totalBaseUSD,
      image: selectedPlanCourses[0].image || '/images/quran-study-hero.jpg',
      features: selectedPlanCourses.map((c) => c.title),
      syllabus: selectedPlanCourses.flatMap((c) => c.syllabus.slice(0, 2)),
    };
    setSelectedCourseForEnroll(customBundleCourse);
  };

  const handleWhatsAppCustomPlan = () => {
    if (!selectedPlanCourses.length) return;
    const courseListText = selectedPlanCourses
      .map((c, idx) => `${idx + 1}. ${c.title} (Rs. ${calculateWeeklyFee(c.feePKR, c.feeUSD, selectedFrequency).feePKR.toLocaleString()} / $${calculateWeeklyFee(c.feePKR, c.feeUSD, selectedFrequency).feeUSD})`)
      .join('\n');
    const message = [
      `Assalam-o-Alaikum! I want to enroll in a Custom Course Plan at ${siteSettings.academyName}:`,
      '',
      courseListText,
      '',
      `Weekly Schedule: ${selectedFrequency} ${selectedFrequency === 1 ? 'Class' : 'Classes'}/Week (${combinedWeeklyFee.classesPerMonth} classes/mo)`,
      `Preferred Shift: ${customPlan.preferredShift}`,
      `Combined Monthly Tuition: Rs. ${combinedWeeklyFee.feePKR.toLocaleString()} PKR / $${combinedWeeklyFee.feeUSD} USD`,
      customPlan.customNotes.trim() ? `Notes: ${customPlan.customNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    openExternalUrl(buildWhatsAppUrl(siteSettings.whatsappNumber, message));
  };

  return (
    <div className="bg-red-950 text-white min-h-screen py-10 px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Page Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-400/30">
            <GraduationCap className="w-4 h-4" />
            <span>Structured Islamic Learning</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-extrabold text-amber-100">
            All Quranic & Islamic Courses
          </h1>
          <p className="text-xs sm:text-sm text-red-200">
            Select any single course or build your own custom multi-course plan (اپنی مرضی کے کورسز منتخب کریں) with 1 to 6 weekly classes.
          </p>
          {adminSession && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActivePage('admin-portal')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-red-950 font-bold text-xs shadow-lg transition-colors"
              >
                <Sliders className="w-4 h-4" />
                <span>Customize All Courses (Admin) →</span>
              </button>
            </div>
          )}
        </div>

        {/* Custom Course Plan Builder (اپنی مرضی کے کورسز منتخب کریں) */}
        <div className="bg-gradient-to-br from-emerald-950/70 via-red-900/80 to-red-950 border-2 border-emerald-500/40 rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-500/20 pb-3">
            <div>
              <h2 className="text-lg sm:text-xl font-serif font-bold text-amber-200 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <span>My Custom Course Selection (اپنی مرضی کے کورسز منتخب کریں)</span>
              </h2>
              <p className="text-xs text-red-200 mt-0.5">
                Pick any courses below, arrange their order, select your shift, and enroll or send your custom study plan directly.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-900/70 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                {selectedPlanCourses.length} Selected
              </span>
              {selectedPlanCourses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomPlan((prev) => ({ ...prev, courseIds: [] }))}
                  className="px-3 py-1 rounded-xl bg-red-900 hover:bg-red-800 text-red-200 text-xs font-bold flex items-center gap-1 border border-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Plan</span>
                </button>
              )}
            </div>
          </div>

          {selectedPlanCourses.length === 0 ? (
            <div className="bg-red-950/70 border border-dashed border-amber-500/30 rounded-xl p-4 text-center text-xs sm:text-sm text-amber-200/90">
              No courses in your custom plan yet. Click <strong>&quot;+ Select Course (اپنی مرضی سے شامل کریں)&quot;</strong> on any course card below to build your personalized study package.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Selected Courses List with Ordering */}
              <div className="lg:col-span-2 space-y-2">
                <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Selected Courses &amp; Priority Order:
                </div>
                <div className="space-y-2">
                  {selectedPlanCourses.map((course, idx) => {
                    const itemPricing = calculateWeeklyFee(course.feePKR, course.feeUSD, selectedFrequency);
                    return (
                      <div
                        key={course.id}
                        className="bg-red-950/90 border border-amber-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-amber-500 text-red-950 font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{course.title}</div>
                            <div className="text-[11px] text-emerald-300 font-semibold">
                              Rs. {itemPricing.feePKR.toLocaleString()} PKR / ${itemPricing.feeUSD} USD ({selectedFrequency} days/wk)
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSelectedCourse(idx, -1)}
                            className="p-1.5 rounded-lg bg-red-900 hover:bg-red-800 text-amber-200 disabled:opacity-30"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedPlanCourses.length - 1}
                            onClick={() => moveSelectedCourse(idx, 1)}
                            className="p-1.5 rounded-lg bg-red-900 hover:bg-red-800 text-amber-200 disabled:opacity-30"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCourseInPlan(course.id)}
                            className="p-1.5 rounded-lg bg-red-800 hover:bg-red-700 text-red-200"
                            title="Remove from custom plan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Shift, Notes & Total Action Box */}
              <div className="bg-red-950/90 border border-emerald-500/30 rounded-xl p-4 flex flex-col justify-between space-y-3 text-xs">
                <div className="space-y-3">
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Preferred 8-Hour Shift:</label>
                    <select
                      value={customPlan.preferredShift}
                      onChange={(e) => setCustomPlan((prev) => ({ ...prev, preferredShift: e.target.value }))}
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
                    >
                      {shifts.map((s) => (
                        <option key={s.id} value={`${s.name} (${s.timingPKT})`}>
                          {s.name} ({s.timingPKT})
                        </option>
                      ))}
                      <option value="Flexible / Any Available Shift">Flexible / Any Available Shift</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-amber-300 font-bold mb-1">Custom Learning Notes (اختیاری):</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Female teacher, Urdu medium, siblings sharing..."
                      value={customPlan.customNotes}
                      onChange={(e) => setCustomPlan((prev) => ({ ...prev, customNotes: e.target.value }))}
                      className="w-full bg-red-900 border border-red-700 text-white rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="bg-red-900/60 border border-amber-500/30 rounded-xl p-3 space-y-1">
                    <div className="text-[11px] text-red-200">
                      Combined Monthly Total ({selectedFrequency} classes/wk):
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-serif font-black text-amber-300">
                        Rs. {combinedWeeklyFee.feePKR.toLocaleString()} PKR
                      </span>
                      <span className="text-base font-serif font-black text-emerald-400">
                        ${combinedWeeklyFee.feeUSD} USD
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleEnrollCustomPlan}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-red-950 font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Enroll With Custom Courses</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppCustomPlan}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Custom Plan on WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Weekly Class Frequency Selector Bar */}
        <div className="bg-gradient-to-r from-red-900 via-amber-950 to-red-900 border-2 border-amber-500/40 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-400" />
              <div>
                <span className="font-serif font-bold text-amber-200 text-sm sm:text-base">
                  Choose Weekly Class Schedule (ہفتہ وار کلاسز کا انتخاب کریں):
                </span>
                <p className="text-[11px] text-red-200">
                  Select 1, 2, 3, 4, 5, or 6 days/week. Course fees below automatically adjust in both USD ($) and PKR (Rs.).
                </p>
              </div>
            </div>
            <div className="text-[11px] font-bold text-amber-300 bg-red-950/80 px-3 py-1 rounded-full border border-amber-500/30 self-start sm:self-center">
              Active: {selectedFrequency} {selectedFrequency === 1 ? 'Class' : 'Classes'} / Week ({selectedFrequency * 4} Classes/mo)
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {WEEKLY_CLASS_PLANS.map((plan) => {
              const isSelected = selectedFrequency === plan.daysPerWeek;
              return (
                <button
                  key={plan.daysPerWeek}
                  type="button"
                  onClick={() => setSelectedFrequency(plan.daysPerWeek)}
                  className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-between ${
                    isSelected
                      ? 'bg-amber-500 text-red-950 border-amber-300 font-extrabold shadow-lg scale-102 ring-2 ring-amber-300/50'
                      : 'bg-red-950/70 border-red-800 text-red-100 hover:border-amber-500/60 hover:bg-red-900/60'
                  }`}
                >
                  <span className="text-xs font-black">
                    {plan.daysPerWeek} {plan.daysPerWeek === 1 ? 'Class' : 'Classes'} / Wk
                  </span>
                  <span className={`text-[10px] mt-0.5 ${isSelected ? 'text-red-900 font-bold' : 'text-red-300'}`}>
                    {plan.classesPerMonth} classes / month
                  </span>
                  {plan.badge && (
                    <span
                      className={`text-[9px] mt-1.5 px-2 py-0.5 rounded-full font-bold uppercase ${
                        isSelected
                          ? 'bg-red-950 text-amber-300'
                          : 'bg-red-900 text-amber-200 border border-amber-500/30'
                      }`}
                    >
                      {plan.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300 uppercase tracking-wider">
            <Filter className="w-4 h-4 text-amber-400" />
            <span>Filter Courses ({filteredCourses.length} shown):</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-red-950 text-amber-200 border border-red-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-amber-400"
            >
              <option value="all">All Categories</option>
              <option value="qaida">Noorani Qaida</option>
              <option value="tajweed">Nazra &amp; Tajweed</option>
              <option value="hifz">Hifz-ul-Quran</option>
              <option value="translation">Translation &amp; Tafseer</option>
              <option value="ladies">Ladies Special</option>
              <option value="kids">Kids Islamic Studies</option>
              <option value="arabic">Arabic Language</option>
            </select>

            {/* Audience Filter */}
            <select
              value={selectedAudience}
              onChange={(e) => setSelectedAudience(e.target.value)}
              className="bg-red-950 text-amber-200 border border-red-700 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-amber-400"
            >
              <option value="all">All Target Audiences</option>
              <option value="Children">Children</option>
              <option value="Adults">Adults</option>
              <option value="Ladies">Ladies Only</option>
              <option value="Everyone">Everyone</option>
            </select>

            <button
              type="button"
              onClick={() => setShowOnlySelected((prev) => !prev)}
              className={`px-3.5 py-2 rounded-xl text-sm font-bold border transition-colors ${
                showOnlySelected
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-red-950 border-red-700 text-amber-200 hover:border-amber-400'
              }`}
            >
              {showOnlySelected ? 'Showing Custom Plan Only' : `My Selected (${selectedPlanCourses.length})`}
            </button>
          </div>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length === 0 ? (
          <div className="bg-red-900/50 border border-amber-500/30 rounded-2xl p-10 text-center space-y-3">
            <p className="text-base font-bold text-amber-200">No courses match your selected filters.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedAudience('all');
                setShowOnlySelected(false);
              }}
              className="px-4 py-2 rounded-xl bg-amber-500 text-red-950 font-bold text-xs"
            >
              Show All Available Courses
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
              const planPricing = calculateWeeklyFee(course.feePKR, course.feeUSD, selectedFrequency);
              const allPlans = getAllWeeklyPlansForCourse(course.feePKR, course.feeUSD);
              const isExpanded = expandedCoursePlanId === course.id;
              const isInCustomPlan = customPlan.courseIds.includes(course.id);

              return (
                <div
                  key={course.id}
                  className={`bg-gradient-to-b from-red-900 to-red-950 border rounded-2xl overflow-hidden shadow-xl transition-all flex flex-col justify-between group ${
                    isInCustomPlan
                      ? 'border-emerald-400 ring-2 ring-emerald-400/40'
                      : 'border-amber-500/30 hover:border-amber-400'
                  }`}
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
                      {course.targetAudience} • {course.level}
                    </span>
                    {course.customBadge && (
                      <span className="absolute top-3 right-3 bg-emerald-600/95 text-white text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow">
                        {course.customBadge}
                      </span>
                    )}
                    <div className="absolute bottom-3 right-3 bg-amber-500 text-red-950 text-sm font-black px-3.5 py-1.5 rounded-xl shadow-lg flex flex-col items-end">
                      <span>Rs. {planPricing.feePKR.toLocaleString()} PKR / ${planPricing.feeUSD} USD</span>
                      <span className="text-xs font-bold text-red-900">
                        {selectedFrequency} {selectedFrequency === 1 ? 'day' : 'days'}/wk ({planPricing.classesPerMonth} classes/mo)
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <h3 className="font-serif font-bold text-xl sm:text-2xl text-amber-200">{course.title}</h3>
                      {course.titleUrdu && (
                        <div className="text-xs font-bold text-emerald-300">{course.titleUrdu}</div>
                      )}
                      <p className="text-sm text-red-100/90 leading-relaxed">{course.description}</p>
                    </div>

                    {/* Frequency Fee Comparison Quick Bar */}
                    <div className="bg-red-950/90 border border-red-800/80 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="text-amber-300 font-bold flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-emerald-400" />
                          <span>Monthly Fee ({selectedFrequency} {selectedFrequency === 1 ? 'Class' : 'Classes'}/Wk):</span>
                        </span>
                        <span className="font-extrabold text-amber-200">
                          {planPricing.classesPerMonth} Classes
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between pt-1 border-t border-red-800/40">
                        <div>
                          <span className="text-xl font-serif font-black text-amber-300">
                            Rs. {planPricing.feePKR.toLocaleString()}
                          </span>
                          <span className="text-xs text-red-300 ml-1">PKR</span>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-serif font-black text-emerald-400">
                            ${planPricing.feeUSD}
                          </span>
                          <span className="text-xs text-red-300 ml-1">USD</span>
                        </div>
                      </div>

                      {/* Expand All 1 to 6 Plans Button */}
                      <button
                        type="button"
                        onClick={() => setExpandedCoursePlanId(isExpanded ? null : course.id)}
                        className="w-full mt-1 pt-1.5 border-t border-red-800/50 flex items-center justify-between text-xs font-bold text-amber-300 hover:text-amber-200"
                      >
                        <span>{isExpanded ? 'Hide 1-6 Days Fee Breakdown' : 'View All 1 to 6 Classes/Week Rates'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isExpanded && (
                        <div className="pt-2 space-y-1.5 border-t border-red-800/60">
                          <div className="text-xs text-amber-200 font-bold mb-1">
                            Full 1 to 6 Days/Week Fee Distribution:
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-xs">
                            {allPlans.map((p) => (
                              <div
                                key={p.daysPerWeek}
                                className={`p-2 rounded-lg border flex flex-col justify-between ${
                                  selectedFrequency === p.daysPerWeek
                                    ? 'bg-amber-500/20 border-amber-400 text-white font-bold'
                                    : 'bg-red-900/40 border-red-800 text-red-200'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold">{p.daysPerWeek} {p.daysPerWeek === 1 ? 'Day' : 'Days'}/wk</span>
                                  <span className="text-xs text-red-300">({p.classesPerMonth} cls)</span>
                                </div>
                                <div className="flex items-center justify-between mt-1">
                                  <span className="text-emerald-300 font-bold">Rs. {p.feePKR.toLocaleString()}</span>
                                  <span className="text-amber-300 font-bold">${p.feeUSD}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Features & Syllabus */}
                    <div className="space-y-2 border-t border-red-800 pt-3 text-sm text-red-200">
                      <div className="font-bold text-amber-300 text-sm">Key Highlights:</div>
                      <ul className="space-y-1.5">
                        {course.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 space-y-2">
                      <button
                        type="button"
                        onClick={() => toggleCourseInPlan(course.id)}
                        className={`w-full font-bold py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 border transition-colors ${
                          isInCustomPlan
                            ? 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-400'
                            : 'bg-red-950 hover:bg-red-900 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {isInCustomPlan ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        <span>
                          {isInCustomPlan
                            ? 'In My Custom Plan (Click to Remove)'
                            : '+ Select Course (اپنی مرضی سے شامل کریں)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedCourseForEnroll(course)}
                        className="w-full bg-amber-500 hover:bg-amber-400 text-red-950 font-bold py-3 rounded-xl shadow-lg text-sm sm:text-base flex items-center justify-center gap-2 transition-colors"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Enroll Now (Free 3-Day Trial)</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
