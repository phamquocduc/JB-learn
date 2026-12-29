import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  PencilSquareIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import Modal from './ui/Modal';
import { Button } from './common';
import Badge from './ui/Badge';
import RubyText from './ui/RubyText';
import AudioPlayer from './ui/AudioPlayer';
import GrammarExample from './ui/GrammarExample';
import ReviewRating from './ui/ReviewRating';
import {
  getCardTypeLabel,
  getStudyStatusLabel,
  getEffectiveCardStatus,
  parseExamples,
  extractCardFields,
} from '../constants/cards';
import { isCardDue } from '../services/ankiScheduler';

export default function DetailModal({
  card,
  status = 'unseen',
  srsState = null,
  onStatusChange,
  onClose,
  onEditCard,
  onDeleteCard,
}) {
  const { t } = useTranslation(['study', 'common']);

  if (!card) return null;

  const cardFields = extractCardFields(card);
  const frontText = cardFields.rawFront;
  const speakText = cardFields.cleanWord || frontText;
  const reading = cardFields.reading;
  const displayStatus = getEffectiveCardStatus(status, srsState);
  const isDue = Boolean(
    srsState &&
      srsState.state !== 'new' &&
      (srsState.is_due || isCardDue(srsState))
  );
  const examples = parseExamples(card.examples);

  const headerBadges = (
    <div className="flex items-center gap-2 flex-wrap">
      <Badge variant="lesson">
        {card.lesson || t('study:flashcard.generalLesson')}
      </Badge>
      {card.level && <Badge variant="level">{card.level}</Badge>}
      {card.card_type && getCardTypeLabel(card.card_type) && (
        <Badge variant="type">{getCardTypeLabel(card.card_type)}</Badge>
      )}
      <Badge variant={displayStatus}>{getStudyStatusLabel(displayStatus)}</Badge>
      {srsState && srsState.state !== 'new' && (
        <Badge variant={isDue ? 'due' : 'srs'}>
          {isDue
            ? t('study:flashcard.dueBadge')
            : t('study:detail.cycleBadge', {
                interval: srsState.interval_display,
              })}
        </Badge>
      )}
    </div>
  );

  const headerButtons = (
    <>
      {(card.can_edit ?? (card.can_manage || card.is_owner)) && onEditCard && (
        <Button
          variant="secondary"
          size="icon"
          onClick={() => {
            onClose();
            onEditCard(card);
          }}
          aria-label={t('study:detail.editAria', { frontText })}
        >
          <PencilSquareIcon className="w-4 h-4" aria-hidden="true" />
        </Button>
      )}
      {(card.can_delete ?? (card.can_manage || card.is_owner)) &&
        onDeleteCard && (
          <Button
            variant="destructive"
            size="icon"
            onClick={() => onDeleteCard(card)}
            aria-label={t('study:detail.deleteAria', { frontText })}
          >
            <TrashIcon className="w-4 h-4" aria-hidden="true" />
          </Button>
        )}
    </>
  );

  return (
    <Modal
      isOpen={Boolean(card)}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      titleId="detail-modal-title"
      headerContent={headerBadges}
      headerActions={headerButtons}
      closeAriaLabel={t('study:detail.closeAria')}
      headerClassName="bg-slate-50"
      bodyClassName="p-4 sm:p-6 flex flex-col gap-4 sm:gap-5"
      footerClassName="bg-white"
      footer={
        <div className="w-full">
          <ReviewRating
            currentStatus={status}
            srsState={srsState}
            showIntervals
            onRate={(nextStatus) => onStatusChange?.(card.id, nextStatus)}
          />
        </div>
      }
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2
          id="detail-modal-title"
          className="text-xl font-semibold text-slate-900"
        >
          <RubyText text={frontText} reading={reading} />
        </h2>
        <AudioPlayer text={speakText} />
      </div>

      <div>
        <span className="block text-xs font-medium text-slate-500 mb-1.5">
          {t('study:detail.meaningLabel')}
        </span>
        <div className="bg-sky-50 border border-sky-200 rounded-surface p-4 text-sky-900 font-semibold text-base">
          {card.meaning}
        </div>
      </div>

      {card.conjugation && (
        <div>
          <span className="block text-xs font-medium text-slate-500 mb-1.5">
            {t('study:detail.conjugationLabel')}
          </span>
          <div className="w-full bg-slate-50 border border-slate-200 px-4 py-3 rounded-surface text-sky-800 text-base font-medium font-jp">
            {card.conjugation}
          </div>
        </div>
      )}

      {card.usage_notes && (
        <div>
          <span className="block text-xs font-medium text-slate-500 mb-1.5">
            {t('study:detail.usageNotesLabel')}
          </span>
          <div className="bg-slate-50 border border-slate-200 border-l-2 border-l-sky-700 p-4 text-sm text-slate-700 rounded-surface">
            {card.usage_notes}
          </div>
        </div>
      )}

      {examples.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="block text-xs font-medium text-slate-500 tabular-nums">
            {t('study:detail.examplesCount', { count: examples.length })}
          </span>
          <div className="flex flex-col gap-2">
            {examples.map((ex, idx) => (
              <GrammarExample key={idx} example={ex} index={idx} />
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
