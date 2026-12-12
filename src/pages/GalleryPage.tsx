import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';

export const GalleryPage: React.FC = () => {
  const galleryItems = [
    {
      title: 'Monthly Khatam-e-Quran Dua Session in Memory of Zaitoon Bibi',
      category: 'Events',
      image: '/images/quran-study-hero.jpg',
    },
    {
      title: 'Hifz Completion Graduation Ceremony 2026',
      category: 'Graduation',
      image: '/images/tajweed-calligraphy.jpg',
    },
    {
      title: 'International Student Tajweed Competition',
      category: 'Competitions',
      image: '/images/islamic-library-study.jpg',
    },
    {
      title: 'Ladies Quran & Fiqh Seminar - Sister Qarias Session',
      category: 'Ladies Section',
      image: '/images/islamic-community-banner.jpg',
    },
    {
      title: 'Kids Noorani Qaida Interactive Learning Class',
      category: 'Kids Classes',
      image: '/images/quran-teacher-studio.jpg',
    },
  ];

  return (
    <div className="bg-red-950 text-white min-h-screen py-10 px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-400/30">
            <ImageIcon className="w-4 h-4" />
            <span>Academy Life & Milestones</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-extrabold text-amber-100">
            Photo & Video Gallery
          </h1>
          <p className="text-xs sm:text-sm text-red-200">
            Highlights of Hifz graduations, Tajweed competitions, and Islamic events at Shaheen Al Zaitoon Quran Academy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {galleryItems.map((item, idx) => (
            <div
              key={idx}
              className="bg-red-900/60 border border-amber-500/30 rounded-2xl overflow-hidden shadow-xl group hover:border-amber-400 transition-all"
            >
              <div className="relative h-56 overflow-hidden">
                <SafeImage
                  src={item.image}
                  fallbackSrc="/images/quran-study-hero.jpg"
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 bg-red-950/90 text-amber-300 text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border border-amber-500/40">
                  {item.category}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-serif font-bold text-sm text-amber-200">{item.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

