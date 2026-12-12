import React, { useState } from 'react';
import { Calendar, FileText, CheckCircle, Video, Download, UserPlus } from 'lucide-react';
import { useAcademy } from '../context/AcademyContext';

export const StudentPortalPage: React.FC = () => {
  const { students, courses, teachers, setActivePage } = useAcademy();
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const currentStudent =
    students.find((s) => s.id === selectedStudentId) || students[0];
  const currentCourse =
    courses.find((c) => c.id === currentStudent?.courseId) || courses[0];
  const currentTeacher =
    teachers.find((t) => t.id === currentStudent?.teacherId) || teachers[0];

  const downloadStudyMaterial = (type: 'qaida' | 'duas') => {
    const isQaida = type === 'qaida';
    const filename = isQaida
      ? 'Noorani-Qaida-Makharij-Guide.html'
      : '40-Masnoon-Duas-Study-Guide.html';

    const htmlContent = isQaida
      ? `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Noorani Qaida & Makharij Color Chart</title><style>body{font-family:Georgia,serif;padding:32px;line-height:1.7;color:#1f2937}h1{color:#7f1d1d}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#fef3c7}</style></head><body><h1>Shaheen Al Zaitoon Online Quran Academy</h1><h2>Noorani Qaida Color-Coded Makharij Guide</h2><p>Prepared for: <strong>${currentStudent?.name || 'Academy Student'}</strong></p><table><tr><th>Makhraj Area</th><th>Arabic Letters</th><th>Articulation Point</th></tr><tr><td>Al-Halq (Throat)</td><td dir="rtl" style="font-size:22px">ء هـ ع ح غ خ</td><td>Lower, middle, and upper throat chambers</td></tr><tr><td>Al-Lisan (Tongue)</td><td dir="rtl" style="font-size:22px">ق ك ج ش ي ض ل ن ر ط د ت ص ز س ظ ذ ث</td><td>Root, middle, edges, and tip of the tongue</td></tr><tr><td>Ash-Shafatan (Lips)</td><td dir="rtl" style="font-size:22px">ف و ب م</td><td>Inner lower lip and meeting of both lips</td></tr><tr><td>Al-Khayshoom (Nasal)</td><td dir="rtl" style="font-size:22px">نّ مّ (Ghunnah)</td><td>Nasal passage resonance held for 2 counts</td></tr></table><p style="margin-top:24px">Tip: Use File &rarr; Print &rarr; Save as PDF to keep a printable copy.</p></body></html>`
      : `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Selected Masnoon Duas with Translation</title><style>body{font-family:Georgia,serif;padding:32px;line-height:1.7;color:#1f2937}h1{color:#7f1d1d}.card{border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin:12px 0;background:#fffbeb}.ar{font-size:22px;direction:rtl;color:#991b1b;font-weight:bold}</style></head><body><h1>Shaheen Al Zaitoon Online Quran Academy</h1><h2>Essential Masnoon Duas & Daily Adhkar Study Sheet</h2><p>Student: <strong>${currentStudent?.name || 'Academy Student'}</strong></p><div class="card"><h3>Before Starting Any Good Deed</h3><div class="ar">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</div><p>In the name of Allah, the Entirely Merciful, the Especially Merciful.</p></div><div class="card"><h3>Seeking Beneficial Knowledge</h3><div class="ar">رَبِّ زِدْنِي عِلْمًا</div><p>My Lord, increase me in knowledge. (Surah Ta-Ha 20:114)</p></div><div class="card"><h3>Before Sleeping</h3><div class="ar">اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا</div><p>O Allah, in Your name I die and I live.</p></div><div class="card"><h3>Upon Waking Up</h3><div class="ar">الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ</div><p>All praise is for Allah who gave us life after having taken it from us and unto Him is the resurrection.</p></div><p style="margin-top:24px">Tip: Use File &rarr; Print &rarr; Save as PDF to keep a printable copy.</p></body></html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadNote(`Downloaded ${filename}`);
    setTimeout(() => setDownloadNote(null), 4000);
  };

  if (!currentStudent) {
    return (
      <div className="bg-red-950 text-white min-h-screen py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto bg-red-900/60 border-2 border-amber-500/40 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <UserPlus className="w-12 h-12 text-amber-400 mx-auto" />
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
            Student Portal Ready for Enrollment
          </h1>
          <p className="text-xs sm:text-sm text-red-200 leading-relaxed">
            No active student record is currently enrolled. Book a free 3-day trial class to generate a student ID, attendance log, and live classroom link.
          </p>
          <button
            onClick={() => setActivePage('admissions')}
            className="bg-amber-500 hover:bg-amber-400 text-red-950 font-extrabold text-xs px-6 py-3 rounded-xl shadow-lg"
          >
            Enroll for Free 3-Day Trial →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-red-950 text-white min-h-screen py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-red-900 via-amber-950 to-red-900 border-2 border-amber-500/50 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-500 text-red-950 font-bold flex items-center justify-center text-2xl font-serif shrink-0">
              {currentStudent.name.charAt(0)}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-300 font-bold">
                Student Portal • ID: {currentStudent.id}
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-amber-100">
                Welcome, {currentStudent.name}
              </h1>
              <p className="text-xs text-red-200">
                Guardian: {currentStudent.guardianName} • Enrolled since {currentStudent.joinDate}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {students.length > 1 && (
              <select
                aria-label="Select Student Profile"
                value={currentStudent.id}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="bg-red-950 text-amber-200 border border-amber-500/40 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-400"
              >
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.id})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setActivePage('live-classes')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-6 py-3 rounded-xl shadow-lg flex items-center gap-2 transform hover:scale-105 transition-all"
            >
              <Video className="w-4 h-4" />
              <span>Join Live Virtual Class</span>
            </button>
          </div>
        </div>

        {/* Dashboard Metric Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-5 space-y-1">
            <div className="text-xs text-red-300">Active Course</div>
            <div className="text-lg font-bold font-serif text-amber-200">
              {currentCourse?.title || 'Online Quran Learning'}
            </div>
            <div className="text-[11px] text-amber-300">
              Teacher: {currentTeacher?.name || 'Certified Academy Qari'}
            </div>
          </div>

          <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-5 space-y-1">
            <div className="text-xs text-red-300">Current Progress</div>
            <div className="text-2xl font-bold font-serif text-amber-200">Juz / Para {currentStudent.currentPara}</div>
            <div className="w-full bg-red-950 rounded-full h-2 mt-2 border border-red-800">
              <div
                className="bg-amber-400 h-2 rounded-full"
                style={{ width: `${currentStudent.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-5 space-y-1">
            <div className="text-xs text-red-300">Attendance Rate</div>
            <div className="text-2xl font-bold font-serif text-emerald-400">{currentStudent.attendanceRate}%</div>
            <div className="text-[11px] text-emerald-300">Regular & Punctual</div>
          </div>

          <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-5 space-y-1">
            <div className="text-xs text-red-300">Fee Payment Status</div>
            <div className="text-lg font-bold text-emerald-400 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" />
              <span>{currentStudent.feeStatus}</span>
            </div>
            <button
              onClick={() => setActivePage('fee-payment')}
              className="text-[11px] text-amber-300 hover:underline font-bold"
            >
              EasyPaisa Receipt Portal →
            </button>
          </div>
        </div>

        {/* Schedule & Syllabus Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-6 space-y-4">
            <h3 className="font-serif font-bold text-lg text-amber-200 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              <span>Upcoming Class Schedule</span>
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-red-950/80 rounded-xl border border-red-800 flex justify-between items-center">
                <div>
                  <div className="font-bold text-white">Next Lesson: Makharij & Ghunnah Rules</div>
                  <div className="text-red-300">Teacher: {currentTeacher?.name || 'Certified Academy Qari'}</div>
                </div>
                <div className="text-amber-300 font-mono font-bold">Today, 5:00 PM PKT</div>
              </div>
              <div className="p-3 bg-red-950/80 rounded-xl border border-red-800 flex justify-between items-center">
                <div>
                  <div className="font-bold text-white">Daily Hifz Revision (Manzil)</div>
                  <div className="text-red-300">Para {currentStudent.currentPara} Revision</div>
                </div>
                <div className="text-amber-300 font-mono font-bold">Tomorrow, 5:00 PM PKT</div>
              </div>
            </div>
          </div>

          <div className="bg-red-900/60 border border-amber-500/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif font-bold text-lg text-amber-200 flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <span>Study Notes & Tajweed Material</span>
              </h3>
              {downloadNote && (
                <span className="text-[11px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-semibold">
                  {downloadNote}
                </span>
              )}
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-red-950/80 rounded-xl border border-red-800 flex justify-between items-center gap-3">
                <span>Noorani Qaida Color-Coded Makharij Chart</span>
                <button
                  type="button"
                  onClick={() => downloadStudyMaterial('qaida')}
                  className="text-amber-300 hover:text-amber-200 font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Guide</span>
                </button>
              </div>
              <div className="p-3 bg-red-950/80 rounded-xl border border-red-800 flex justify-between items-center gap-3">
                <span>Essential Masnoon Duas with Translation</span>
                <button
                  type="button"
                  onClick={() => downloadStudyMaterial('duas')}
                  className="text-amber-300 hover:text-amber-200 font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Guide</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

