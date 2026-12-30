import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import Card from './ui/Card';
import { Button } from './common';
import Badge from './ui/Badge';
import RubyText from './ui/RubyText';
import AudioPlayer from './ui/AudioPlayer';
import AnswerOption from './ui/AnswerOption';
import GrammarExample from './ui/GrammarExample';
import ReviewRating from './ui/ReviewRating';
import EmptyState from './ui/EmptyState';
import {
  getCardTypeLabel,
  getStudyStatusLabel,
  getEffectiveCardStatus,
  getCardStatusTheme,
  parseExamples,
} from '../constants/cards';
import { isCardDue } from '../services/ankiScheduler';
import { useStudyNavigation } from '../hooks/useStudyNavigation';

export default function PracticeView({
  cards = [],
  currentIndex = 0,
  onIndexChange,
  statusMap = {},
  srsMap = {},
  onStatusChange,
  initialReturnCardId = null,
}) {
  const { t } = useTranslation(['study', 'common']);
  const [selectedAnswerByCard, setSelectedAnswerByCard] = useState({});
  const activeCardKeyRef = useRef('');

  const clearCardAnswers = useCallback((extraCardId = null) => {
    const outgoingKey = activeCardKeyRef.current;
    const extraKey = extraCardId != null ? String(extraCardId) : '';
    if (!outgoingKey && !extraKey) return;
    setSelectedAnswerByCard((prev) => {
      if (!(outgoingKey in prev) && (!extraKey || !(extraKey in prev))) {
        return prev;
      }
      const next = { ...prev };
      if (outgoingKey) delete next[outgoingKey];
      if (extraKey) delete next[extraKey];
      return next;
    });
  }, []);

  const handleBeforeNavigate = useCallback(
    ({ targetCardId }) => {
      clearCardAnswers(targetCardId);
    },
    [clearCardAnswers]
  );

  const {
    activeIndex,
    currentCard,
    handleNext,
    handlePrev,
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

  const cardKey = currentCard ? String(currentCard.id || activeIndex) : '';
  useEffect(() => {
    activeCardKeyRef.current = cardKey;
  }, [cardKey]);
  const selectedIdx = cardKey ? selectedAnswerByCard[cardKey] : undefined;
  const isAnswered = typeof selectedIdx === 'number';

  const options = useMemo(() => {
    if (!currentCard || cards.length === 0) return [];
    const correctMeaning =
      currentCard.meaning || t('study:practice.fallbackMeaning');
    const otherMeanings = [];
    const seen = new Set([correctMeaning]);

    const seed = Number(currentCard.id || activeIndex) + 7;
    for (let i = 0; i < cards.length && otherMeanings.length < 3; i += 1) {
      const idx = (activeIndex + 1 + i * 3 + seed) % cards.length;
      const candidate = cards[idx]?.meaning;
      if (candidate && !seen.has(candidate)) {
        seen.add(candidate);
        otherMeanings.push(candidate);
      }
    }

    const pool = [
      { text: correctMeaning, isCorrect: true },
      ...otherMeanings.map((m) => ({ text: m, isCorrect: false })),
    ];

    // Deterministic rotation based on card id / index
    const shift = seed % pool.length;
    return [...pool.slice(shift), ...pool.slice(0, shift)];
  }, [currentCard, cards, activeIndex, t]);

  if (!cards || cards.length === 0) {
    return (
      <EmptyState
        title={t('study:flashcard.emptyTitle')}
        description={t('study:flashcard.emptyDesc')}
      />
    );
  }

  const frontText = currentCard.front_text || currentCard.grammar;
  const reading = currentCard.extra_data?.reading || '';
  const isKanjiCard = currentCard.card_type === 'kanji';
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
  const examples = parseExamples(currentCard.examples);
  const normalizeText = (val) =>
    String(val || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const normConjugation = normalizeText(currentCard.conjugation);
  const normNotes = normalizeText(currentCard.usage_notes);
  const showConjugation =
    Boolean(normConjugation) &&
    (isAnswered || currentCard.card_type !== 'vocabulary') &&
    !(
      normNotes &&
      normNotes !== normConjugation &&
      normNotes.includes(normConjugation)
    );
  const showUsageNotes =
    Boolean(normNotes) && !(showConjugation && normNotes === normConjugation);
  const progressPct = Math.min(
    100,
    Math.round(((activeIndex + 1) / Math.max(cards.length, 1)) * 100)
  );
  const showStudyStatusBadge = !(isCurrentDue && displayStatus === 'unseen');

  const handleSelectOption = (idx) => {
    if (isAnswered) return;
    setSelectedAnswerByCard((prev) => ({
      ...prev,
      [cardKey]: idx,
    }));
  };

  return (
    <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col justify-between gap-3.5 sm:gap-4">
      <div className="flex-1 sm:flex-none flex flex-col gap-3 w-full">
        {/* Session Progress Header */}
        <div className="w-full flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-500">
              {t('study:flashcard.sessionProgress')}
            </span>
            <span className="font-semibold text-slate-800 tabular-nums">
              {t('study:practice.counter', {
                current: activeIndex + 1,
                total: cards.length,
              })}
            </span>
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

        <Card
          className={`flex-1 min-h-[524px] sm:flex-none sm:min-h-0 sm:max-h-[calc(100dvh-250px)] overflow-hidden p-0 flex flex-col bg-white ${statusTheme.border} transition-colors duration-150`}
        >
          {/* Status-Themed Card Header */}
          <div
            className={`px-4 py-2.5 sm:px-5 sm:py-3 border-b ${statusTheme.headerBg} ${statusTheme.headerBorder} flex items-center justify-between gap-2 flex-wrap shrink-0`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <Badge variant="lesson">
                {currentCard.lesson || t('study:flashcard.generalLesson')}
              </Badge>
              {currentCard.level && (
                <Badge variant="level">{currentCard.level}</Badge>
              )}
              {currentCard.card_type && getCardTypeLabel(currentCard.card_type) && (
                <Badge variant={currentCard.card_type}>
                  {getCardTypeLabel(currentCard.card_type)}
                </Badge>
              )}
              {showStudyStatusBadge && (
                <Badge variant={displayStatus}>
                  {getStudyStatusLabel(displayStatus)}
                </Badge>
              )}
              {currentSrs && currentSrs.state !== 'new' && (
                <Badge variant={isCurrentDue ? 'due' : 'srs'}>
                  {isCurrentDue
                    ? t('study:flashcard.dueBadge')
                    : t('study:flashcard.cycleBadge', { interval: currentSrs.interval_display })}
                </Badge>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5 sm:gap-4">
            {/* Prompt & Listening Section */}
            <div className="bg-slate-50 border border-slate-200 rounded-surface p-3.5 sm:p-4 flex flex-col items-center text-center gap-2 sm:gap-3 shrink-0">
              <span className="text-xs font-medium text-slate-500">
                {isKanjiCard ? t('study:practice.kanjiPrompt') : t('study:practice.audioPrompt')}
              </span>
              {isKanjiCard && !isAnswered ? (
                <div className="text-3xl sm:text-5xl font-bold text-slate-900 font-jp py-2">
                  {frontText}
                </div>
              ) : (
                <>
                  <div className="text-2xl sm:text-3xl font-bold text-slate-900">
                    <RubyText text={frontText} reading={reading} />
                  </div>
                  {showConjugation && (
                    <div className="text-sm text-sky-800 font-medium font-jp">
                      {currentCard.conjugation}
                    </div>
                  )}
                  <AudioPlayer text={frontText} />
                </>
              )}
            </div>

            {/* Options */}
            <div className="flex flex-col gap-2 shrink-0">
              {options.map((opt, idx) => {
                let optState = 'idle';
                if (isAnswered) {
                  if (opt.isCorrect) {
                    optState = 'correct';
                  } else if (selectedIdx === idx) {
                    optState = 'incorrect';
                  }
                }
                return (
                  <AnswerOption
                    key={`${cardKey}-${idx}`}
                    index={idx}
                    label={opt.text}
                    state={optState}
                    disabled={isAnswered}
                    onSelect={() => handleSelectOption(idx, opt)}
                  />
                );
              })}
            </div>

            {/* Explanation after answering */}
            {isAnswered && (showUsageNotes || examples.length > 0) && (
              <div className="flex flex-col gap-3 pt-3 border-t border-slate-200 shrink-0">
                {showUsageNotes && (
                  <div className="bg-sky-50 border border-sky-200 rounded-surface p-3 text-sm text-slate-800">
                    <span className="block text-xs font-medium text-sky-800 mb-1">
                      {t('study:practice.usageNotesHeading')}
                    </span>
                    {currentCard.usage_notes}
                  </div>
                )}

                {examples.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium text-slate-500">
                      {t('study:practice.examplesHeading')}
                    </span>
                    <GrammarExample example={examples[0]} index={0} />
                  </div>
                )}
              </div>
            )}
          </div>

          {isAnswered && (
            <div className="px-4 pb-3 sm:px-5 sm:pb-4 shrink-0 bg-white">
              <ReviewRating
                currentStatus={currentStatus}
                srsState={currentSrs}
                showIntervals
                onRate={handleRate}
              />
            </div>
          )}
        </Card>
      </div>

      {/* Compact Icon-Only Navigation Footer (Câu trước / Câu tiếp theo) */}
      <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2 sm:gap-3">
        <Button
          variant="secondary"
          size="sm"
          onClick={handlePrev}
          aria-label={t('study:practice.prevAria')}
          title={t('study:practice.prevAria')}
          className="h-9 sm:h-10 sm:w-12"
        >
          <ChevronLeftIcon className="w-4 h-4" aria-hidden="true" />
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={handleNext}
          aria-label={t('study:practice.nextAria')}
          title={t('study:practice.nextAria')}
          className="h-9 sm:h-10 sm:w-12"
        >
          <ChevronRightIcon className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
