import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  isValidStudyRating,
  precomputeNextStudyPlan,
  resolveStudyTransition,
} from '../services/ankiScheduler';

/**
 * Shared Mediator hook managing Anki-priority card navigation (next, prev, shuffle, rate)
 * across FlashcardView and PracticeView.
 */
export function useStudyNavigation({
  cards = [],
  currentIndex = 0,
  srsMap = {},
  initialReturnCardId = null,
  onIndexChange,
  onStatusChange,
  onNavigate,
}) {
  const [returnState, setReturnState] = useState(() => ({
    baseProp: initialReturnCardId,
    value: initialReturnCardId,
  }));
  const [skippedDueIds, setSkippedDueIds] = useState([]);

  const pendingNextCardIdRef = useRef(null);
  const returnCardIdRef = useRef(initialReturnCardId);
  const skippedDueIdsRef = useRef([]);
  const srsMapRef = useRef(srsMap);
  const cardsRef = useRef(cards);

  const effectiveReturnCardId =
    returnState.baseProp === initialReturnCardId
      ? returnState.value
      : initialReturnCardId;

  const setReturnCardId = useCallback(
    (nextVal) => {
      setReturnState({ baseProp: initialReturnCardId, value: nextVal });
    },
    [initialReturnCardId]
  );

  useEffect(() => {
    srsMapRef.current = srsMap;
  }, [srsMap]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  useEffect(() => {
    returnCardIdRef.current = effectiveReturnCardId;
  }, [effectiveReturnCardId]);

  const activeIndex =
    cards.length === 0 ? 0 : Math.min(currentIndex, cards.length - 1);
  const currentCard = cards[activeIndex] || cards[0] || null;
  const currentCardId = currentCard?.id ?? null;

  const precomputedPlan = useMemo(
    () =>
      precomputeNextStudyPlan(cards, srsMap, activeIndex, currentCardId, {
        returnCardId: effectiveReturnCardId,
        excludedDueCardIds: skippedDueIds,
      }),
    [cards, srsMap, activeIndex, currentCardId, effectiveReturnCardId, skippedDueIds]
  );

  const precomputedPlanRef = useRef(precomputedPlan);
  useEffect(() => {
    precomputedPlanRef.current = precomputedPlan;
  }, [precomputedPlan]);

  // Keep index aligned with target card ID if a status filter removes the rated card from `cards`
  useEffect(() => {
    if (pendingNextCardIdRef.current != null) {
      const targetId = pendingNextCardIdRef.current;
      pendingNextCardIdRef.current = null;
      if (
        cards.length > 0 &&
        String(cards[activeIndex]?.id) !== String(targetId)
      ) {
        const idx = cards.findIndex((c) => String(c.id) === String(targetId));
        if (idx >= 0) {
          onIndexChange?.(idx, targetId);
        } else {
          onIndexChange?.(0, cards[0]?.id ?? null);
        }
      }
    }
  }, [cards, activeIndex, onIndexChange]);

  const applyImmediateChange = useCallback(
    (targetIndex, targetCardId = null, direction = 'next', nextReturnCardId = undefined) => {
      const latestCards = cardsRef.current;
      if (!latestCards || latestCards.length === 0) return;

      let resolvedIdx = targetIndex;
      if (targetCardId != null) {
        const foundIdx = latestCards.findIndex(
          (c) => String(c.id) === String(targetCardId)
        );
        if (foundIdx >= 0) {
          resolvedIdx = foundIdx;
        }
      }
      resolvedIdx = Math.max(0, Math.min(resolvedIdx, latestCards.length - 1));

      pendingNextCardIdRef.current = targetCardId;
      onNavigate?.({
        resolvedIdx,
        targetCardId: targetCardId ?? latestCards[resolvedIdx]?.id ?? null,
        direction,
        nextReturnCardId,
      });
      onIndexChange?.(resolvedIdx, targetCardId, nextReturnCardId);
    },
    [onIndexChange, onNavigate]
  );

  const navigateAction = useCallback(
    (action, { resetSkipped = false, directionResolver } = {}) => {
      if (cards.length === 0) return;
      if (action === 'shuffle' && cards.length <= 1) return;

      const transition = resolveStudyTransition(
        precomputedPlan,
        action,
        cards,
        srsMapRef.current,
        activeIndex,
        currentCardId,
        {
          returnCardId: returnCardIdRef.current,
          excludedDueCardIds: resetSkipped ? [] : skippedDueIdsRef.current,
        }
      );

      const nextSkipped = resetSkipped ? [] : transition.nextSkippedDueIds;
      skippedDueIdsRef.current = nextSkipped;
      setSkippedDueIds(nextSkipped);
      returnCardIdRef.current = transition.resumeCardId;
      setReturnCardId(transition.resumeCardId);

      const dir = directionResolver ? directionResolver(transition) : 'next';
      applyImmediateChange(
        transition.targetIndex,
        transition.targetCardId,
        dir,
        transition.resumeCardId
      );
    },
    [cards, activeIndex, currentCardId, precomputedPlan, setReturnCardId, applyImmediateChange]
  );

  const handleNext = useCallback(
    () => navigateAction('next', { directionResolver: () => 'next' }),
    [navigateAction]
  );

  const handlePrev = useCallback(
    () =>
      navigateAction('prev', {
        directionResolver: (t) => (t.hasDueLearningCard ? 'next' : 'prev'),
      }),
    [navigateAction]
  );

  const handleShuffle = useCallback(
    () => navigateAction('shuffle', { directionResolver: () => 'next' }),
    [navigateAction]
  );

  const handleRate = useCallback(
    (nextRating) => {
      if (!currentCardId) return;
      const preRatePlan = precomputedPlanRef.current || precomputedPlan;
      const result = onStatusChange?.(currentCardId, nextRating);
      const latestSrsMap = result?.srsMap || srsMapRef.current || srsMap;
      srsMapRef.current = latestSrsMap;

      if (isValidStudyRating(nextRating) && cards.length > 0) {
        const transition = resolveStudyTransition(
          preRatePlan,
          'rate',
          cards,
          latestSrsMap,
          activeIndex,
          currentCardId,
          {
            returnCardId: returnCardIdRef.current,
            excludedDueCardIds: [],
          }
        );
        skippedDueIdsRef.current = [];
        setSkippedDueIds([]);
        returnCardIdRef.current = transition.resumeCardId;
        setReturnCardId(transition.resumeCardId);
        applyImmediateChange(
          transition.targetIndex,
          transition.targetCardId,
          'next',
          transition.resumeCardId
        );
      }
    },
    [
      currentCardId,
      cards,
      activeIndex,
      precomputedPlan,
      onStatusChange,
      srsMap,
      applyImmediateChange,
      setReturnCardId,
    ]
  );

  return {
    activeIndex,
    currentCard,
    currentCardId,
    precomputedPlan,
    handleNext,
    handlePrev,
    handleShuffle,
    handleRate,
  };
}
