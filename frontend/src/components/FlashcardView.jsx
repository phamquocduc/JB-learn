import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowPathIcon,
  ArrowsRightLeftIcon,
  PencilSquareIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { Button, Toggle } from './common';
import AudioPlayer from './ui/AudioPlayer';
import Flashcard from './ui/Flashcard';
import ReviewRating from './ui/ReviewRating';
import EmptyState from './ui/EmptyState';
import {
  getEffectiveCardStatus,
  getCardStatusTheme,
  extractCardFields,
} from '../constants/cards';
import { isCardDue } from '../services/ankiScheduler';
import { useStudyNavigation } from '../hooks/useStudyNavigation';

const FURIGANA_STORAGE_KEY = 'jb_show_furigana';

const SLIDE_CLASS_MAP = {
  'out-left': 'flashcard-slide-out-left',
  'in-right': 'flashcard-slide-in-right',
  'out-second': 'flashcard-slide-out-right',
  'out-right': 'flashcard-slide-out-right',
  'in-left': 'flashcard-slide-in-left',
};

export default function FlashcardView({
  cards = [],
  currentIndex = 0,
  onIndexChange,
  statusMap = {},
  srsMap = {},
  onStatusChange,
  onEditCard,
  onDeleteCard,
  disabledShortcuts = false,
  initialReturnCardId = null,
}) {
  const { t } = useTranslation(['study', 'common']);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showFurigana, setShowFurigana] = useState(() => {
    try {
      const saved = window.localStorage.getItem(FURIGANA_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [suppressFlipTransition, setSuppressFlipTransition] = useState(false);
  const [slidePhase, setSlidePhase] = useState(null);
  const slideInTimerRef = useRef(null);

  const clearSlideTimers = useCallback(() => {
    if (slideInTimerRef.current) {
      clearTimeout(slideInTimerRef.current);
      slideInTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearSlideTimers, [clearSlideTimers]);

  const handleToggleFlip = useCallback(() => {
    setSuppressFlipTransition(false);
    setIsFlipped((prev) => !prev);
  }, []);

  const handleToggleFurigana = useCallback((nextVal) => {
    setShowFurigana(nextVal);
    try {
      window.localStorage.setItem(FURIGANA_STORAGE_KEY, String(nextVal));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const handleBeforeNavigate = useCallback(
    ({ direction }) => {
      clearSlideTimers();
      setSuppressFlipTransition(true);
      setIsFlipped(false);

      const inPhase = direction === 'prev' ? 'in-left' : 'in-right';
      setSlidePhase(inPhase);

      slideInTimerRef.current = setTimeout(() => {
        setSlidePhase(null);
        setSuppressFlipTransition(false);
      }, 180);
    },
    [clearSlideTimers]
  );

  const {
    activeIndex,
    currentCard,
    handleNext,
    handlePrev,
    handleShuffle,
    handleRate,
  } = useStudyNavigation({
    cards,
    currentIndex,
    srsMap,
    initialReturnCardId,
    onIndexChange,
    onStatusChange,
    onNavigate: handleBeforeNavigate,
  });

  useEffect(() => {
    if (disabledShortcuts) return;

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'A' ||
          target.closest?.('[role="dialog"]'))
      ) {
        return;
      }

      if (e.code === 'Space') {
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        handleToggleFlip();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (isFlipped) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate('again');
        } else if (e.key === '2') {
          e.preventDefault();
          handleRate('learned');
        } else if (e.key === '3') {
          e.preventDefault();
          handleRate('remembered');
        } else if (e.key === '4') {
          e.preventDefault();
          handleRate('mastered');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    handleNext,
    handlePrev,
    handleToggleFlip,
    handleRate,
    isFlipped,
    disabledShortcuts,
  ]);

  if (!cards || cards.length === 0) {
    return (
      <EmptyState
        title={t('study:flashcard.emptyTitle')}
        description={t('study:flashcard.emptyDesc')}
      />
    );
  }

  const cardFields = extractCardFields(currentCard);
  const frontText = cardFields.rawFront;
  const speakText = cardFields.cleanWord || frontText;
  const currentSrs = srsMap[String(currentCard.id)] || null;
  const currentStatus =
    statusMap[String(currentCard.id)] || currentSrs?.status || 'unseen';
  const displayStatus = getEffectiveCardStatus(currentStatus, currentSrs);
  const isCurrentDue = Boolean(
    currentSrs &&
      currentSrs.state !== 'new' &&
      (currentSrs.is_due || isCardDue(currentSrs))
  );
  const statusTheme = getCardStatusTheme(displayStatus, isCurrentDue);
  const progressPct = Math.min(
    100,
    Math.round(((activeIndex + 1) / Math.max(cards.length, 1)) * 100)
  );

  const cardHeaderRight = (
    <>
      <AudioPlayer text={speakText} iconOnly />
      {(currentCard.can_edit ??
        (currentCard.can_manage || currentCard.is_owner)) &&
        onEditCard && (
          <Button
            variant="secondary"
            size="icon"
            onClick={() => onEditCard(currentCard)}
            aria-label={t('study:flashcard.editAria', { frontText })}
          >
            <PencilSquareIcon className="w-4 h-4" aria-hidden="true" />
          </Button>
        )}
      {(currentCard.can_delete ??
        (currentCard.can_manage || currentCard.is_owner)) &&
        onDeleteCard && (
          <Button
            variant="destructive"
            size="icon"
            onClick={() => onDeleteCard(currentCard)}
            aria-label={t('study:flashcard.deleteAria', { frontText })}
          >
            <TrashIcon className="w-4 h-4" aria-hidden="true" />
          </Button>
        )}
    </>
  );

  const slideAnimClass = slidePhase ? SLIDE_CLASS_MAP[slidePhase] || '' : '';

  return (
    <div className="max-w-[840px] mx-auto w-full flex-1 flex flex-col justify-between gap-3.5 sm:gap-4">
      <div className="flex-1 sm:flex-none flex flex-col gap-3 w-full">
        {/* Session Progress Header */}
        <div className="w-full flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-500">
              {t('study:flashcard.sessionProgress')}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <Toggle
                checked={showFurigana}
                onChange={handleToggleFurigana}
                label={t('study:flashcard.furigana')}
                ariaLabel={t('study:flashcard.furiganaAria')}
                size="sm"
              />
              <span className="font-semibold text-slate-800 tabular-nums">
                {t('study:flashcard.counter', {
                  current: activeIndex + 1,
                  total: cards.length,
                })}
              </span>
            </div>
          </div>
          <div
            className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('study:flashcard.sessionProgress')}
          >
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-primary transition-all duration-200"
            />
          </div>
        </div>

        {/* 3D Flip Scene + Subtle Stacked Deck Layer */}
        <Flashcard
          card={currentCard}
          theme={statusTheme}
          isFlipped={isFlipped}
          onToggleFlip={handleToggleFlip}
          suppressFlipTransition={suppressFlipTransition}
          slideAnimClass={slideAnimClass}
          animate3D
          showFurigana={showFurigana}
          showStackLayer={cards.length > 1}
          sceneClassName="flex-1 min-h-[524px] sm:flex-none sm:min-h-0 sm:h-[484px]"
          headerRight={cardHeaderRight}
          frontHint={
            <p className="text-xs text-slate-400 flex items-center justify-center gap-1.5 mt-1">
              <span>{t('study:flashcard.flipHintBefore')}</span>
              <kbd className="px-1.5 py-0.5 rounded-badge border border-slate-200 bg-slate-50 text-slate-600 text-[11px] font-medium font-sans">
                Space
              </kbd>
              <span>{t('study:flashcard.flipHintAfter')}</span>
            </p>
          }
          backFooter={
            <ReviewRating
              currentStatus={currentStatus}
              srsState={currentSrs}
              showIntervals
              onRate={handleRate}
            />
          }
        />
      </div>

      {/* Compact Icon-Only Control Buttons (Trước / Lật thẻ / Ngẫu nhiên / Tiếp) */}
      <div className="grid grid-cols-4 sm:flex sm:items-center sm:justify-between w-full gap-2 sm:gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={handlePrev}
          aria-label={t('study:flashcard.prevAria')}
          title={t('study:flashcard.prevAria')}
          className="h-9 sm:h-10 sm:w-12"
        >
          <ChevronLeftIcon className="w-4 h-4" aria-hidden="true" />
        </Button>

        <div className="col-span-2 grid grid-cols-2 sm:flex sm:items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleToggleFlip}
            aria-label={
              isFlipped
                ? t('study:flashcard.hide')
                : t('study:flashcard.reveal')
            }
            title={
              isFlipped
                ? t('study:flashcard.hide')
                : t('study:flashcard.reveal')
            }
            className="h-9 sm:h-10 sm:w-12"
          >
            <ArrowPathIcon
              className={`w-4 h-4 transition-transform duration-300 ${
                isFlipped ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleShuffle}
            aria-label={t('study:flashcard.shuffleAria')}
            title={t('study:flashcard.shuffleAria')}
            className="h-9 sm:h-10 sm:w-12"
          >
            <ArrowsRightLeftIcon className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleNext}
          aria-label={t('study:flashcard.nextAria')}
          title={t('study:flashcard.nextAria')}
          className="h-9 sm:h-10 sm:w-12"
        >
          <ChevronRightIcon className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
