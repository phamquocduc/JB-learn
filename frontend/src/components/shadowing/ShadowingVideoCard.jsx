import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PlayIcon } from '@heroicons/react/24/outline';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { formatNumber } from '../../utils/formatters';

const TOPIC_LABEL_KEYS = {
  life: 'shadowing:topics.life',
  conversation: 'shadowing:topics.conversation',
  business: 'shadowing:topics.business',
  news: 'shadowing:topics.news',
  culture: 'shadowing:topics.culture',
};

const LEVEL_BADGE_CLASSES = {
  N5: 'bg-emerald-50 text-emerald-800 border-transparent',
  N4: 'bg-teal-50 text-teal-800 border-transparent',
  N3: 'bg-blue-50 text-blue-700 border-transparent',
  N2: 'bg-violet-50 text-violet-700 border-transparent',
  N1: 'bg-rose-50 text-rose-700 border-transparent',
};

const TOPIC_COVER_STYLES = {
  life: { bg: 'bg-blue-50', glyph: 'text-blue-200/90', char: '金' },
  conversation: { bg: 'bg-amber-50', glyph: 'text-amber-200/90', char: '話' },
  business: { bg: 'bg-emerald-50', glyph: 'text-emerald-200/90', char: '仕' },
  news: { bg: 'bg-violet-50', glyph: 'text-violet-200/90', char: '働' },
  culture: { bg: 'bg-rose-50', glyph: 'text-rose-200/90', char: '桜' },
};

const DEFAULT_COVER_STYLE = {
  bg: 'bg-teal-50',
  glyph: 'text-teal-200/90',
  char: '聞',
};

function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

/**
 * ShadowingVideoCard
 * Responsive video card with YouTube/uploaded thumbnail or soft topic-keyed pastel fallback cover.
 */
export default function ShadowingVideoCard({
  video,
  studiedSegmentsCount = 0,
}) {
  const { t } = useTranslation('shadowing');
  const [imgFailed, setImgFailed] = useState(false);

  if (!video) return null;

  const totalSegments = video.total_segments || video.segments?.length || 0;
  const progressPercent =
    totalSegments > 0
      ? Math.min(100, Math.round((studiedSegmentsCount / totalSegments) * 100))
      : 0;

  const level = video.level || 'N3';
  const topicLabel = TOPIC_LABEL_KEYS[video.topic]
    ? t(TOPIC_LABEL_KEYS[video.topic])
    : video.topic || t('shadowing:topics.general');
  const isYouTube = video.media_source === 'youtube' || Boolean(video.youtube_id);
  const thumbnailUrl = !imgFailed
    ? video.youtube_id
      ? `https://img.youtube.com/vi/${video.youtube_id}/hqdefault.jpg`
      : video.thumbnail_url || null
    : null;
  const coverStyle = TOPIC_COVER_STYLES[video.topic] || DEFAULT_COVER_STYLE;
  const fallbackChar = coverStyle.char;

  return (
    <Link
      to={`/shadowing/${video.id}`}
      className="group block focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 rounded-surface"
    >
      <Card className="overflow-hidden flex flex-col h-full border-slate-200/60 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:border-slate-200 group-hover:shadow-[0_10px_24px_rgba(15,23,42,0.08)]">
        {/* Thumbnail Stage (16:9) */}
        <div
          className={`relative aspect-video w-full overflow-hidden ${
            thumbnailUrl ? 'bg-slate-100' : coverStyle.bg
          }`}
        >
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
              loading="lazy"
              onLoad={(e) => {
                if (e.currentTarget.naturalWidth <= 120) setImgFailed(true);
              }}
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center select-none ${coverStyle.glyph}`}
              aria-hidden="true"
            >
              <span className="text-[116px] sm:text-[124px] font-bold font-jp leading-none transition-transform duration-300 ease-out group-hover:scale-110">
                {fallbackChar}
              </span>
            </div>
          )}

          {/* Source Badge (top right) */}
          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 bg-slate-900/80 text-white text-[11px] px-2 py-0.5 rounded-full font-medium">
            {isYouTube ? (
              <>
                <PlayIcon className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>YouTube</span>
              </>
            ) : (
              <span>{t('sources.upload')}</span>
            )}
          </div>

          {/* Duration Badge (bottom right) */}
          {(video.duration_seconds || video.duration) > 0 && (
            <div className="absolute bottom-2.5 right-2.5 z-10 bg-slate-900/80 text-white text-[11px] px-2 py-0.5 rounded-full font-medium tabular-nums">
              {formatDuration(video.duration_seconds || video.duration)}
            </div>
          )}

          {/* Centered Circular Play Button */}
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors duration-200">
            <div className="w-11 h-11 rounded-full bg-white text-slate-900 shadow-[0_4px_12px_rgba(15,23,42,0.12)] flex items-center justify-center transition-all duration-200 ease-out group-hover:scale-110 group-hover:bg-primary group-hover:text-white">
              <PlayIcon className="w-5 h-5 ml-0.5 fill-current" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge className={LEVEL_BADGE_CLASSES[level] || LEVEL_BADGE_CLASSES.N3}>
                {level}
              </Badge>
              <Badge variant="secondary" className="border-transparent">
                {topicLabel}
              </Badge>
            </div>

            <h3 className="text-sm sm:text-base font-semibold text-slate-900 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
              {video.title}
            </h3>
          </div>

          {/* Bottom Stats & Progress */}
          <div className="flex flex-col gap-1.5 mt-auto pt-1">
            <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
              <span>
                {totalSegments > 0
                  ? t('videoCard.progressText', {
                      studied: formatNumber(studiedSegmentsCount),
                      total: formatNumber(totalSegments),
                    })
                  : t('videoCard.segmentsCount', {
                      count: formatNumber(totalSegments),
                    })}
              </span>
              {progressPercent > 0 ? (
                <span className="text-primary font-medium">
                  {t('videoCard.percentPracticed', {
                    percent: progressPercent,
                  })}
                </span>
              ) : (
                <span className="text-slate-400">
                  {t('videoCard.notPracticed')}
                </span>
              )}
            </div>

            <div
              className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('videoCard.progressAria', {
                percent: progressPercent,
              })}
            >
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
