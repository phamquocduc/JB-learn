import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  PlayIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import Badge from '../ui/Badge';
import { Button } from '../common';
import shadowingBannerA from '../../assets/shadowing/shadowing-banner-a.png';
import shadowingBannerB from '../../assets/shadowing/shadowing-banner-b.png';
import shadowingBannerC from '../../assets/shadowing/shadowing-banner-c.png';
import { getLastShadowingSession } from '../../services/shadowingProgress';
import { formatNumber } from '../../utils/formatters';

const SHADOWING_BANNERS = [
  shadowingBannerA,
  shadowingBannerB,
  shadowingBannerC,
];
const SHADOWING_BANNER_STORAGE_KEY = 'jb_shadowing_banner_idx';

function pickNextBannerIndex() {
  try {
    const raw = window.localStorage.getItem(SHADOWING_BANNER_STORAGE_KEY);
    const prev = raw === null ? -1 : Number.parseInt(raw, 10);
    const next = Number.isNaN(prev) ? 0 : (prev + 1) % SHADOWING_BANNERS.length;
    window.localStorage.setItem(SHADOWING_BANNER_STORAGE_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

const MODE_LABEL_KEYS = {
  Shadowing: 'shadowing:modes.shadowing',
  'Phát âm': 'shadowing:modes.pronunciation',
  'Luyện nghe': 'shadowing:modes.listening',
  'Bài tập': 'shadowing:modes.exercise',
};

const LEVEL_BADGE_CLASSES = {
  N5: 'bg-emerald-50 text-emerald-800 border-transparent',
  N4: 'bg-teal-50 text-teal-800 border-transparent',
  N3: 'bg-blue-50 text-blue-700 border-transparent',
  N2: 'bg-violet-50 text-violet-700 border-transparent',
  N1: 'bg-rose-50 text-rose-700 border-transparent',
};

/**
 * ShadowingResumeHero
 * Warm Flat UI hero banner allowing both Guests and Authenticated Users
 * to immediately resume practicing, with 3 embedded KPI stat tiles.
 */
export default function ShadowingResumeHero({
  currentUser = null,
  fallbackVideo = null,
  activeVideoStudiedCount = 0,
  totalVideos = 0,
  totalPracticed = 0,
  completionRate = 0,
  onOpenAddVideo,
}) {
  const { t } = useTranslation(['shadowing', 'common']);
  const navigate = useNavigate();
  const [bannerIndex] = useState(pickNextBannerIndex);
  const bannerSrc = SHADOWING_BANNERS[bannerIndex] || shadowingBannerC;
  const session = getLastShadowingSession(currentUser);

  const hasSavedSession = Boolean(session && session.videoId);
  const targetVideoId = hasSavedSession ? session.videoId : fallbackVideo?.id;

  const segmentNum = hasSavedSession ? (session.segmentIndex ?? 0) + 1 : 1;
  const videoTitle = hasSavedSession
    ? (fallbackVideo && String(fallbackVideo.id) === String(session.videoId)
        ? fallbackVideo.title
        : session.videoTitle) || t('shadowing:hero.latestFallback')
    : fallbackVideo?.title || t('shadowing:hero.emptyTitle');
  const level = hasSavedSession
    ? session.level || fallbackVideo?.level || 'N3'
    : fallbackVideo?.level || 'N3';
  const mode = hasSavedSession ? session.mode || 'Shadowing' : 'Shadowing';
  const modeLabel = t(MODE_LABEL_KEYS[mode] || 'shadowing:modes.shadowing');
  const totalLines =
    fallbackVideo?.total_segments || fallbackVideo?.segments?.length || 0;

  const handleResume = () => {
    if (!targetVideoId) {
      onOpenAddVideo?.();
      return;
    }
    const params = new URLSearchParams();
    if (hasSavedSession && session.mode) params.append('mode', session.mode);
    if (hasSavedSession && session.segmentIndex !== undefined) {
      params.append('seg', String(session.segmentIndex));
    }
    navigate(
      `/shadowing/${targetVideoId}${params.toString() ? `?${params.toString()}` : ''}`
    );
  };

  const kpiItems = [
    {
      key: 'videos',
      value: formatNumber(totalVideos),
      label: t('shadowing:library.stats.videos'),
    },
    {
      key: 'practiced',
      value: formatNumber(totalPracticed),
      label: t('shadowing:library.stats.practicedSegments'),
    },
    {
      key: 'completion',
      value: `${completionRate}%`,
      label: t('shadowing:library.stats.completion'),
    },
  ];

  const metaParts = [
    t('shadowing:hero.segmentStatus', {
      num: formatNumber(segmentNum),
      status: hasSavedSession
        ? t('shadowing:hero.inProgress')
        : t('shadowing:hero.ready'),
    }),
  ];
  if (totalLines > 0) {
    metaParts.push(
      t('shadowing:hero.practicedLines', {
        studied: formatNumber(activeVideoStudiedCount),
        total: formatNumber(totalLines),
      })
    );
  }

  return (
    <section className="relative overflow-hidden rounded-surface bg-[var(--color-hero-cream)] border border-slate-200/50 shadow-[0_2px_10px_rgba(15,23,42,0.03)] px-4 py-4 sm:px-6 sm:py-5 md:min-h-[188px] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
      <img
        src={bannerSrc}
        alt=""
        aria-hidden="true"
        className="hidden md:block pointer-events-none select-none absolute inset-y-1.5 right-3 h-[calc(100%-12px)] w-auto max-w-[46%] object-contain object-right opacity-85"
      />

      <div className="relative z-10 flex flex-col gap-2.5 min-w-0 flex-1">
        {/* Top pill badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="h-7 px-3 rounded-full bg-[var(--color-hero-cream-pill)] text-[var(--color-hero-cream-ink)] text-xs font-semibold inline-flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0"
              aria-hidden="true"
            />
            {t('shadowing:hero.continueHeading')}
          </span>
          {targetVideoId && (
            <>
              <Badge
                className={
                  LEVEL_BADGE_CLASSES[level] || LEVEL_BADGE_CLASSES.N3
                }
              >
                {level}
              </Badge>
              <Badge className="bg-white/85 text-slate-700 border-transparent">
                {modeLabel}
              </Badge>
            </>
          )}
        </div>

        {/* Title & progress line */}
        <div className="flex flex-col gap-0.5 max-w-2xl min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug line-clamp-1">
            {videoTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
            {metaParts.join(' · ')}
          </p>
        </div>

        {/* Primary Resume CTA */}
        <div className="pt-0.5">
          <Button
            variant="primary"
            size="sm"
            onClick={handleResume}
            className="gap-2 sm:h-9 sm:px-4"
          >
            <PlayIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('shadowing:hero.resumeCta')}</span>
            <ArrowRightIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Open KPI Strip (matched to CoursesPage, text-only without icons) */}
      <div className="relative z-10 grid grid-cols-3 gap-3 sm:gap-0 self-start lg:self-auto shrink-0">
        {kpiItems.map(({ key, value, label }, idx) => (
          <div
            key={key}
            className={`flex flex-col min-w-0 ${
              idx === 0
                ? 'sm:pr-6'
                : idx === 1
                  ? 'sm:px-6 sm:border-l sm:border-slate-300/60'
                  : 'sm:pl-6 sm:border-l sm:border-slate-300/60'
            }`}
          >
            <span className="text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
              {value}
            </span>
            <span className="text-[11px] sm:text-xs text-slate-700 whitespace-nowrap truncate">
              {label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
