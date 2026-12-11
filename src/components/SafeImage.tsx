import React, { useState, useEffect } from 'react';
import { BookOpen } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackSrc?: string;
}

const LOCAL_IMAGE_MAP: Array<[string, string]> = [
  ['1596040033229', '/images/zaitoon-organic-goods.jpg'],
  ['1587049352846', '/images/zaitoon-organic-goods.jpg'],
  ['1592945403244', '/images/zaitoon-organic-goods.jpg'],
  ['1544716278', '/images/islamic-library-study.jpg'],
  ['1585036156171', '/images/tajweed-calligraphy.jpg'],
  ['1584286595398', '/images/tajweed-calligraphy.jpg'],
  ['1564121211835', '/images/islamic-community-banner.jpg'],
  ['1519817650390', '/images/islamic-library-study.jpg'],
  ['1579783902614', '/images/tajweed-calligraphy.jpg'],
  ['1542816417', '/images/quran-study-hero.jpg'],
  ['1609599006353', '/images/quran-study-hero.jpg'],
  ['1507003211169', '/images/quran-teacher-studio.jpg'],
  ['1500648767791', '/images/quran-teacher-studio.jpg'],
  ['1472099645785', '/images/quran-teacher-studio.jpg'],
  ['1534528741775', '/images/islamic-library-study.jpg'],
  ['1544005313', '/images/islamic-library-study.jpg'],
  ['1519741497674', '/images/islamic-community-banner.jpg'],
];

export function resolveLocalAssetUrl(url: string | undefined, fallback = '/images/quran-study-hero.jpg'): string {
  if (!url) return fallback;
  if (url.startsWith('/') || url.startsWith('data:')) return url;
  if (url.includes('unsplash.com')) {
    for (const [token, localPath] of LOCAL_IMAGE_MAP) {
      if (url.includes(token)) return localPath;
    }
    return fallback;
  }
  return url;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackSrc = '/images/quran-study-hero.jpg',
  className = '',
  ...rest
}) => {
  const resolvedInitial = resolveLocalAssetUrl(src, fallbackSrc);
  const [currentSrc, setCurrentSrc] = useState(resolvedInitial);
  const [failedTwice, setFailedTwice] = useState(false);

  useEffect(() => {
    setCurrentSrc(resolveLocalAssetUrl(src, fallbackSrc));
    setFailedTwice(false);
  }, [src, fallbackSrc]);

  if (failedTwice) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-red-900 via-amber-950 to-red-950 text-amber-300/80 p-4 text-center ${className}`}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-80" />
        <span className="text-xs font-serif font-semibold line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setFailedTwice(true);
        }
      }}
      {...rest}
    />
  );
};
