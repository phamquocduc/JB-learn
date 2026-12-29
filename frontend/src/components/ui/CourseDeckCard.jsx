import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  PencilSquareIcon,
  TrashIcon,
  ArrowRightIcon,
} from '@heroicons/react/24/outline';
import Badge from './Badge';
import { Button } from '../common';

const EXAM_TITLE_REGEX = /mondai|đề thi|luyện thi|shinkanzen|exam|jlpt test/i;
const TOPIC_TITLE_REGEX = /tượng thanh|chuyên đề|onomatopoeia|đồng nghĩa|synonym/i;

function getCourseFocusTag(course) {
  const titleText = String(course?.title || '');
  if (EXAM_TITLE_REGEX.test(titleText)) return 'exam';
  if (TOPIC_TITLE_REGEX.test(titleText)) return 'topic';
  return 'core';
}

function getFocusBadgeVariant(tag) {
  if (tag === 'exam') return 'exam';
  if (tag === 'topic') return 'topic';
  return 'core';
}

/**
 * Shared Flat UI course deck card used by CoursesPage curriculum grids and CourseDeckPreview.
 */
export default function CourseDeckCard({
  course,
  borderClass = 'border-slate-200',
  studiedCount = 0,
  totalCount,
  canEdit = false,
  canDelete = false,
  onSelect,
  onEdit,
  onDelete,
  preview = false,
  emptyTitlePlaceholder = '...',
  className = '',
}) {
  const { t } = useTranslation('study');
  const total = totalCount ?? course?.card_count ?? 0;
  const studied = studiedCount ?? 0;
  const focusTag = getCourseFocusTag(course);
  const isCompleted = total > 0 && studied >= total;
  const titleText = String(course?.title || '').trim();
  const descText = String(course?.description || '').trim();

  const interactiveProps =
    !preview && onSelect
      ? {
          role: 'button',
          tabIndex: 0,
          onClick: (e) => {
            if (e.target?.closest?.('button')) return;
            onSelect(course);
          },
          onKeyDown: (e) => {
            if (e.target?.closest?.('button')) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(course);
            }
          },
        }
      : {};

  return (
    <div
      {...interactiveProps}
      className={`bg-white border ${borderClass} ${
        !preview && onSelect
          ? 'hover:border-sky-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700'
          : ''
      } rounded-control p-3 flex flex-col justify-between gap-2.5 transition-colors duration-150 ${className}`.trim()}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4
            className={`text-sm font-semibold leading-snug ${
              titleText ? 'text-slate-900' : 'text-slate-300'
            }`}
          >
            {titleText || emptyTitlePlaceholder}
          </h4>
          <p className="text-xs text-slate-500 mt-1 tabular-nums truncate">
            {t('study:courses.cardsCount', { count: total })}
            {studied > 0
              ? ` · ${
                  isCompleted
                    ? t('study:courses.roadmap.completedDeck', { total })
                    : t('study:courses.roadmap.inProgress', {
                        studied,
                        total,
                      })
                }`
              : descText
                ? ` · ${descText}`
                : ''}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Badge variant={getFocusBadgeVariant(focusTag)}>
            {t(`study:courses.focusTags.${focusTag}`)}
          </Badge>
          {course?.is_public === false && (
            <Badge variant="private">{t('study:courses.privateTag')}</Badge>
          )}
        </div>
      </div>

      <div
        className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5">
          {!preview && canEdit && onEdit && (
            <Button
              variant="secondary"
              size="icon"
              className="sm:w-7 sm:h-7 w-7 h-7"
              onClick={() => onEdit(course)}
              aria-label={t('study:courses.editAria', { title: titleText })}
            >
              <PencilSquareIcon className="w-4 h-4" aria-hidden="true" />
            </Button>
          )}
          {!preview && canDelete && onDelete && (
            <Button
              variant="destructive"
              size="icon"
              className="sm:w-7 sm:h-7 w-7 h-7"
              onClick={() => onDelete(course)}
              aria-label={t('study:courses.deleteAria', { title: titleText })}
            >
              <TrashIcon className="w-4 h-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-sky-700 shrink-0">
          <span>
            {studied > 0
              ? t('study:courses.resumeDeck')
              : t('study:courses.openDeck')}
          </span>
          <ArrowRightIcon className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
