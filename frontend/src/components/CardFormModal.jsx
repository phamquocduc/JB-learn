import React, { useState, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@heroicons/react/24/outline';
import Modal from './ui/Modal';
import { Button } from './common';
import Dropdown from './ui/Dropdown';
import Textarea from './ui/Textarea';
import Checkbox from './ui/Checkbox';
import SegmentedTabs from './ui/SegmentedTabs';
import CommonTable from './ui/CommonTable';
import CardTypeSelector from './ui/CardTypeSelector';
import CollapsibleSection from './ui/CollapsibleSection';
import FlashcardPreview from './ui/FlashcardPreview';
import {
  JLPT_LEVELS,
  extractCardFields,
  splitInlineReading,
  parseBulkCardsText,
  BULK_DELIMITERS,
} from '../constants/cards';
import { createCourse, bulkCreateCards } from '../services/api';
import {
  readFormDraft,
  clearFormDraft,
  useFormDraft,
} from '../hooks/useFormDraft';

const BASE_INPUT_CLASS =
  'w-full min-h-10 px-3.5 py-2 rounded-control border text-slate-900 text-sm transition-colors duration-150 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1';
const VALID_INPUT_CLASS =
  'border-slate-200 bg-white hover:border-slate-300 focus:border-sky-700 focus-visible:outline-sky-700';
const INVALID_INPUT_CLASS =
  'border-red-400 bg-red-50/40 focus:border-red-600 focus-visible:outline-red-600';
const REQUIRED_MARK = (
  <span className="text-red-600 ml-0.5" aria-hidden="true">
    *
  </span>
);

const BULK_LIMIT = 200;
const CARD_FORM_ID = 'card-form-modal-form';

export default function CardFormModal({
  isOpen,
  onClose,
  onSubmit,
  onBulkSubmit,
  onCourseCreated,
  initialCard = null,
  defaultCourseId = '',
  defaultType = '',
  defaultLevel = '',
  defaultLesson = '',
  courses = [],
}) {
  const { t } = useTranslation(['study', 'common']);
  const isEditing = Boolean(initialCard);
  const resolvedDefaultCourseId = initialCard
    ? initialCard.course
      ? String(initialCard.course)
      : ''
    : defaultCourseId
      ? String(defaultCourseId)
      : '';
  const initialMatchedCourse = courses.find(
    (c) => String(c.id) === String(resolvedDefaultCourseId)
  );
  const initialSourceCard = initialCard
    ? { ...initialCard, ...(initialCard.source_values || {}) }
    : null;
  const initialExtracted = initialSourceCard
    ? extractCardFields(initialSourceCard)
    : null;

  const baseValues = {
    cardType:
      initialCard?.card_type ||
      initialMatchedCourse?.card_type ||
      defaultType ||
      'vocabulary',
    level:
      initialCard?.level || initialMatchedCourse?.level || defaultLevel || 'N3',
    courseId: resolvedDefaultCourseId,
    lesson:
      initialCard?.lesson || defaultLesson || t('study:cardForm.defaultLesson'),
    isPublic: initialCard
      ? (initialCard.is_public ?? true)
      : initialMatchedCourse
        ? (initialMatchedCourse.is_public ?? true)
        : true,
    frontText: initialExtracted?.cleanWord || '',
    reading: initialExtracted?.reading || '',
    meaning: initialCard?.source_values?.meaning ?? initialCard?.meaning ?? '',
    usageNotes:
      initialCard?.source_values?.usage_notes ?? initialCard?.usage_notes ?? '',
    conjugation: initialExtracted?.hanVietOrConj || '',
    examples:
      initialCard?.source_values?.examples ?? initialCard?.examples ?? '',
    meaningEn: initialCard?.translations?.en?.meaning || '',
    conjugationEn: initialCard?.translations?.en?.conjugation || '',
    usageNotesEn: initialCard?.translations?.en?.usage_notes || '',
    examplesEn: initialCard?.translations?.en?.examples || '',
    showAdvanced: Boolean(
      initialCard &&
        (initialExtracted?.reading ||
          (initialCard?.source_values?.conjugation ?? initialCard?.conjugation) ||
          (initialCard?.source_values?.examples ?? initialCard?.examples) ||
          initialCard?.translations?.en?.meaning ||
          initialCard?.translations?.en?.conjugation ||
          initialCard?.translations?.en?.usage_notes ||
          initialCard?.translations?.en?.examples)
    ),
  };

  const draftKey = initialCard?.id
    ? `jb_card_form_draft:edit:${initialCard.id}`
    : 'jb_card_form_draft:new';
  const [savedDraft] = useState(() => readFormDraft(draftKey));

  const [inputMode, setInputMode] = useState(() =>
    !isEditing && savedDraft?.inputMode === 'bulk' ? 'bulk' : 'single'
  );
  const [cardType, setCardType] = useState(
    () => savedDraft?.cardType || baseValues.cardType
  );
  const [level, setLevel] = useState(
    () => savedDraft?.level || baseValues.level
  );
  const [courseId, setCourseId] = useState(() =>
    savedDraft?.courseId !== undefined ? savedDraft.courseId : baseValues.courseId
  );
  const [lesson, setLesson] = useState(() =>
    savedDraft?.lesson !== undefined ? savedDraft.lesson : baseValues.lesson
  );
  const [isPublic, setIsPublic] = useState(() =>
    typeof savedDraft?.isPublic === 'boolean'
      ? savedDraft.isPublic
      : baseValues.isPublic
  );

  // Single card content fields
  const [frontText, setFrontText] = useState(() =>
    savedDraft?.frontText !== undefined
      ? savedDraft.frontText
      : baseValues.frontText
  );
  const [reading, setReading] = useState(() =>
    savedDraft?.reading !== undefined ? savedDraft.reading : baseValues.reading
  );
  const [meaning, setMeaning] = useState(() =>
    savedDraft?.meaning !== undefined ? savedDraft.meaning : baseValues.meaning
  );
  const [usageNotes, setUsageNotes] = useState(() =>
    savedDraft?.usageNotes !== undefined
      ? savedDraft.usageNotes
      : baseValues.usageNotes
  );
  const [conjugation, setConjugation] = useState(() =>
    savedDraft?.conjugation !== undefined
      ? savedDraft.conjugation
      : baseValues.conjugation
  );
  const [examples, setExamples] = useState(() =>
    savedDraft?.examples !== undefined
      ? savedDraft.examples
      : baseValues.examples
  );

  // Optional English translation fields
  const [contentLang, setContentLang] = useState(
    () => savedDraft?.contentLang || 'vi'
  );
  const [meaningEn, setMeaningEn] = useState(() =>
    savedDraft?.meaningEn !== undefined
      ? savedDraft.meaningEn
      : baseValues.meaningEn
  );
  const [conjugationEn, setConjugationEn] = useState(() =>
    savedDraft?.conjugationEn !== undefined
      ? savedDraft.conjugationEn
      : baseValues.conjugationEn
  );
  const [usageNotesEn, setUsageNotesEn] = useState(() =>
    savedDraft?.usageNotesEn !== undefined
      ? savedDraft.usageNotesEn
      : baseValues.usageNotesEn
  );
  const [examplesEn, setExamplesEn] = useState(() =>
    savedDraft?.examplesEn !== undefined
      ? savedDraft.examplesEn
      : baseValues.examplesEn
  );

  const [showAdvanced, setShowAdvanced] = useState(() =>
    typeof savedDraft?.showAdvanced === 'boolean'
      ? savedDraft.showAdvanced
      : baseValues.showAdvanced
  );
  const [updateAllInCourse, setUpdateAllInCourse] = useState(false);
  const [keepOpen, setKeepOpen] = useState(
    () => Boolean(savedDraft?.keepOpen)
  );

  // Bulk paste fields
  const [delimiter, setDelimiter] = useState(
    () => savedDraft?.delimiter || 'pipe'
  );
  const [bulkText, setBulkText] = useState(
    () => savedDraft?.bulkText || ''
  );

  // Quick new course fields
  const [showNewCourseForm, setShowNewCourseForm] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseError, setNewCourseError] = useState('');
  const [creatingCourse, setCreatingCourse] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const frontInputRef = useRef(null);
  const meaningInputRef = useRef(null);
  const lessonInputRef = useRef(null);
  const bulkTextareaRef = useRef(null);
  const newCourseInputRef = useRef(null);

  const courseOptions = useMemo(
    () => [
      { value: '', label: t('study:cardForm.noCourse') },
      ...courses.map((course) => ({
        value: String(course.id),
        label: `${course.title} (${course.level})`,
      })),
    ],
    [courses, t]
  );

  const levelTabs = useMemo(
    () => JLPT_LEVELS.map((lvl) => ({ id: lvl, label: lvl })),
    []
  );

  const bulkParsed = useMemo(
    () => parseBulkCardsText(bulkText, delimiter),
    [bulkText, delimiter]
  );

  const delimiterSymbol = BULK_DELIMITERS[delimiter] || '|';
  const bulkPlaceholder = useMemo(
    () =>
      delimiter === 'tab'
        ? '苦しい\tくるしい\tKhổ cực, khó khăn\n涙\tなみだ\tNước mắt'
        : t('study:cardForm.bulkPlaceholder', { sep: delimiterSymbol }),
    [delimiter, delimiterSymbol, t]
  );

  const previewColumns = useMemo(
    () => [
      {
        key: 'frontText',
        header: t('study:cardForm.previewFront'),
        render: (row) => (
          <span className="font-jp font-semibold text-slate-900">
            {row.frontText || '—'}
          </span>
        ),
      },
      {
        key: 'reading',
        header: t('study:cardForm.previewReading'),
        render: (row) => (
          <span className="font-jp text-sky-700">{row.reading || '—'}</span>
        ),
      },
      {
        key: 'meaning',
        header: t('study:cardForm.previewBack'),
        render: (row) => (
          <span className="text-slate-700 line-clamp-2">
            {row.meaning || '—'}
          </span>
        ),
      },
      {
        key: 'status',
        header: t('study:cardForm.previewStatus'),
        align: 'right',
        render: (row) => (
          <span
            className={`text-xs font-medium ${
              row.isValid ? 'text-slate-500' : 'text-red-600'
            }`}
          >
            {row.isValid
              ? t('study:cardForm.previewValid')
              : t('study:cardForm.previewMissing')}
          </span>
        ),
      },
    ],
    [t]
  );

  const isKanji = cardType === 'kanji';
  const isGrammar = cardType === 'grammar';
  const conjugationLabel = isKanji
    ? t('study:cardForm.hanVietLabel')
    : isGrammar
      ? t('study:cardForm.grammarStructureLabel')
      : t('study:cardForm.vocabConjugationLabel');

  const clearFieldError = (fieldName) => {
    setFieldErrors((prev) => {
      if (!prev[fieldName]) return prev;
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  };

  const handleFrontBlur = () => {
    const split = splitInlineReading(frontText);
    if (split.hasInlineReading && split.cleanWord) {
      setFrontText(split.cleanWord);
      if (split.reading && !reading.trim()) {
        setReading(split.reading);
      }
    }
  };

  const handleToggleNewCourse = () => {
    setShowNewCourseForm((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => newCourseInputRef.current?.focus(), 0);
      } else {
        setNewCourseTitle('');
        setNewCourseError('');
      }
      return next;
    });
  };

  const handleCreateCourse = async () => {
    if (!newCourseTitle.trim()) {
      setNewCourseError(t('study:cardForm.errors.newCourseNameRequired'));
      newCourseInputRef.current?.focus();
      return;
    }

    setNewCourseError('');
    setErrorMessage('');
    setCreatingCourse(true);
    try {
      const created = await createCourse({
        title: newCourseTitle.trim(),
        level,
        card_type: cardType,
        is_public: Boolean(isPublic),
      });
      await onCourseCreated?.(created);
      setCourseId(String(created.id));
      setNewCourseTitle('');
      setShowNewCourseForm(false);
    } catch (err) {
      setErrorMessage(
        err.message || t('study:cardForm.errors.newCourseCreateFailed')
      );
    } finally {
      setCreatingCourse(false);
    }
  };

  const validateSingleFields = () => {
    const nextErrors = {};
    if (!lesson.trim()) {
      nextErrors.lesson = t('study:cardForm.errors.lessonRequired');
    }
    if (!frontText.trim()) {
      nextErrors.frontText = t('study:cardForm.errors.frontRequired');
    }
    if (!meaning.trim()) {
      nextErrors.meaning = t('study:cardForm.errors.meaningRequired');
    }
    setFieldErrors(nextErrors);

    if (nextErrors.lesson) {
      lessonInputRef.current?.focus();
    } else if (nextErrors.frontText) {
      frontInputRef.current?.focus();
    } else if (nextErrors.meaning) {
      if (contentLang !== 'vi') setContentLang('vi');
      setTimeout(() => meaningInputRef.current?.focus(), 0);
    }
    return Object.keys(nextErrors).length === 0;
  };

  const validateBulkFields = () => {
    const nextErrors = {};
    if (!lesson.trim()) {
      nextErrors.lesson = t('study:cardForm.errors.lessonRequired');
    }
    if (bulkParsed.validRows.length === 0) {
      nextErrors.bulkText = t('study:cardForm.errors.bulkEmpty');
    } else if (bulkParsed.validRows.length > BULK_LIMIT) {
      nextErrors.bulkText = t('study:cardForm.errors.bulkLimitExceeded', {
        max: BULK_LIMIT,
      });
    }
    setFieldErrors(nextErrors);

    if (nextErrors.lesson) {
      lessonInputRef.current?.focus();
    } else if (nextErrors.bulkText) {
      bulkTextareaRef.current?.focus();
    }
    return Object.keys(nextErrors).length === 0;
  };

  const resetSingleInputs = () => {
    setFrontText('');
    setReading('');
    setMeaning('');
    setConjugation('');
    setUsageNotes('');
    setExamples('');
    setMeaningEn('');
    setConjugationEn('');
    setUsageNotesEn('');
    setExamplesEn('');
    setFieldErrors({});
  };

  const hasDraftToPersist = isEditing
    ? cardType !== baseValues.cardType ||
      level !== baseValues.level ||
      courseId !== baseValues.courseId ||
      lesson !== baseValues.lesson ||
      isPublic !== baseValues.isPublic ||
      frontText !== baseValues.frontText ||
      reading !== baseValues.reading ||
      meaning !== baseValues.meaning ||
      usageNotes !== baseValues.usageNotes ||
      conjugation !== baseValues.conjugation ||
      examples !== baseValues.examples ||
      meaningEn !== baseValues.meaningEn ||
      conjugationEn !== baseValues.conjugationEn ||
      usageNotesEn !== baseValues.usageNotesEn ||
      examplesEn !== baseValues.examplesEn
    : Boolean(
        frontText.trim() ||
          reading.trim() ||
          meaning.trim() ||
          usageNotes.trim() ||
          conjugation.trim() ||
          examples.trim() ||
          meaningEn.trim() ||
          conjugationEn.trim() ||
          usageNotesEn.trim() ||
          examplesEn.trim() ||
          bulkText.trim()
      );

  const draftPayload = useMemo(
    () => ({
      inputMode,
      cardType,
      level,
      courseId,
      lesson,
      isPublic,
      frontText,
      reading,
      meaning,
      usageNotes,
      conjugation,
      examples,
      contentLang,
      meaningEn,
      conjugationEn,
      usageNotesEn,
      examplesEn,
      showAdvanced,
      keepOpen,
      delimiter,
      bulkText,
    }),
    [
      inputMode,
      cardType,
      level,
      courseId,
      lesson,
      isPublic,
      frontText,
      reading,
      meaning,
      usageNotes,
      conjugation,
      examples,
      contentLang,
      meaningEn,
      conjugationEn,
      usageNotesEn,
      examplesEn,
      showAdvanced,
      keepOpen,
      delimiter,
      bulkText,
    ]
  );

  useFormDraft({
    storageKey: draftKey,
    value: draftPayload,
    enabled: isOpen,
    shouldPersist: hasDraftToPersist,
  });

  const handleDiscardDraft = () => {
    clearFormDraft(draftKey);
    setCardType(baseValues.cardType);
    setLevel(baseValues.level);
    setCourseId(baseValues.courseId);
    setLesson(baseValues.lesson);
    setIsPublic(baseValues.isPublic);
    setFrontText(baseValues.frontText);
    setReading(baseValues.reading);
    setMeaning(baseValues.meaning);
    setUsageNotes(baseValues.usageNotes);
    setConjugation(baseValues.conjugation);
    setExamples(baseValues.examples);
    setContentLang('vi');
    setMeaningEn(baseValues.meaningEn);
    setConjugationEn(baseValues.conjugationEn);
    setUsageNotesEn(baseValues.usageNotesEn);
    setExamplesEn(baseValues.examplesEn);
    setShowAdvanced(baseValues.showAdvanced);
    setBulkText('');
    setFieldErrors({});
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (showNewCourseForm) {
      setNewCourseError(t('study:cardForm.errors.unsavedNewCourse'));
      newCourseInputRef.current?.focus();
      return;
    }

    if (!isEditing && inputMode === 'bulk') {
      if (!validateBulkFields()) return;
      const cardsPayload = bulkParsed.validRows.map((row) => ({
        card_type: cardType,
        level,
        course: courseId ? Number(courseId) : null,
        lesson: lesson.trim(),
        front_text: row.frontText,
        meaning: row.meaning,
        conjugation: row.reading,
        usage_notes: row.usageNotes,
        examples: '',
        extra_data: row.reading ? { reading: row.reading } : {},
        translations: {},
        is_public: Boolean(isPublic),
      }));

      setSubmitting(true);
      try {
        if (onBulkSubmit) {
          await onBulkSubmit(cardsPayload);
        } else {
          await bulkCreateCards(cardsPayload);
        }
        clearFormDraft(draftKey);
        if (keepOpen) {
          setBulkText('');
          setFieldErrors({});
          setTimeout(() => bulkTextareaRef.current?.focus(), 0);
        } else {
          onClose?.();
        }
      } catch (err) {
        setErrorMessage(err.message || t('study:cardForm.errors.saveFailed'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!validateSingleFields()) return;

    let finalFront = frontText.trim();
    let finalReading = reading.trim();
    if (finalFront) {
      const split = splitInlineReading(finalFront);
      if (split.hasInlineReading && split.cleanWord) {
        finalFront = split.cleanWord;
        if (!finalReading && split.reading) {
          finalReading = split.reading;
        }
      }
    }

    const existingExtra =
      initialCard?.extra_data && typeof initialCard.extra_data === 'object'
        ? { ...initialCard.extra_data }
        : {};
    if (finalReading) {
      existingExtra.reading = finalReading;
    } else {
      delete existingExtra.reading;
    }

    let finalConjugation = conjugation.trim();
    if (isKanji) {
      if (finalConjugation) {
        existingExtra.han_viet = finalConjugation;
      } else {
        delete existingExtra.han_viet;
      }
      if (
        finalReading &&
        finalConjugation &&
        !finalConjugation.includes(finalReading)
      ) {
        finalConjugation = `${finalReading} • ${finalConjugation}`;
      } else {
        finalConjugation = finalConjugation || finalReading;
      }
    } else {
      delete existingExtra.han_viet;
    }

    const existingTranslations =
      initialCard?.translations && typeof initialCard.translations === 'object'
        ? initialCard.translations
        : {};
    const nextEn = {
      ...(existingTranslations.en || {}),
      meaning: meaningEn.trim(),
      conjugation: conjugationEn.trim(),
      usage_notes: usageNotesEn.trim(),
      examples: examplesEn.trim(),
    };
    const cleanedEn = Object.fromEntries(
      Object.entries(nextEn).filter(([, value]) => Boolean(value))
    );
    const nextTranslations = { ...existingTranslations };
    if (Object.keys(cleanedEn).length > 0) {
      nextTranslations.en = cleanedEn;
    } else {
      delete nextTranslations.en;
    }

    const payload = {
      card_type: cardType,
      level,
      course: courseId ? Number(courseId) : null,
      lesson: lesson.trim(),
      front_text: finalFront,
      meaning: meaning.trim(),
      conjugation: finalConjugation,
      usage_notes: usageNotes.trim(),
      examples: examples.trim(),
      extra_data: existingExtra,
      translations: nextTranslations,
      is_public: Boolean(isPublic),
      ...(isEditing && updateAllInCourse ? { update_all_in_course: true } : {}),
    };

    setSubmitting(true);
    try {
      await onSubmit(payload, initialCard?.id);
      clearFormDraft(draftKey);
      if (isEditing || !keepOpen) {
        onClose?.();
      } else {
        resetSingleInputs();
        setTimeout(() => frontInputRef.current?.focus(), 0);
      }
    } catch (err) {
      setErrorMessage(err.message || t('study:cardForm.errors.saveFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const previewCard = useMemo(() => {
    const trimmedFront = frontText.trim();
    const split = splitInlineReading(trimmedFront);
    const resolvedFront =
      split.hasInlineReading && split.cleanWord ? split.cleanWord : trimmedFront;
    const resolvedReading =
      reading.trim() || (split.hasInlineReading ? split.reading : '');
    const trimmedConj = conjugation.trim();

    let resolvedConj = trimmedConj;
    if (cardType === 'kanji') {
      if (resolvedReading && trimmedConj && !trimmedConj.includes(resolvedReading)) {
        resolvedConj = `${resolvedReading} • ${trimmedConj}`;
      } else {
        resolvedConj = trimmedConj || resolvedReading;
      }
    }

    return {
      card_type: cardType,
      level,
      lesson: lesson.trim(),
      is_public: Boolean(isPublic),
      front_text: resolvedFront,
      meaning: meaning.trim(),
      conjugation: resolvedConj,
      usage_notes: usageNotes.trim(),
      examples: examples.trim(),
      extra_data: {
        ...(resolvedReading ? { reading: resolvedReading } : {}),
        ...(cardType === 'kanji' && trimmedConj ? { han_viet: trimmedConj } : {}),
      },
    };
  }, [
    cardType,
    level,
    lesson,
    isPublic,
    frontText,
    reading,
    meaning,
    conjugation,
    usageNotes,
    examples,
  ]);

  const errorEntries = Object.values(fieldErrors);
  const isBulkMode = !isEditing && inputMode === 'bulk';
  const hasAdvancedValues = Boolean(
    reading.trim() ||
      conjugation.trim() ||
      examples.trim() ||
      meaningEn.trim() ||
      conjugationEn.trim() ||
      usageNotesEn.trim() ||
      examplesEn.trim()
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      titleId="card-form-modal-title"
      title={
        isEditing
          ? t('study:cardForm.editTitle')
          : t('study:cardForm.createTitle')
      }
      closeAriaLabel={t('study:cardForm.closeAria')}
      headerActions={
        !isEditing && (
          <SegmentedTabs
            size="sm"
            ariaLabel={t('study:cardForm.modeAria')}
            activeTab={inputMode}
            onChange={(mode) => {
              setInputMode(mode);
              setFieldErrors({});
              setErrorMessage('');
            }}
            tabs={[
              { id: 'single', label: t('study:cardForm.singleMode') },
              { id: 'bulk', label: t('study:cardForm.bulkMode') },
            ]}
          />
        )
      }
      footer={
        <>
          <div className="flex flex-wrap items-center gap-3">
            {!isEditing && (
              <Checkbox
                checked={keepOpen}
                onChange={(e) => setKeepOpen(e.target.checked)}
                label={t('study:cardForm.keepOpen')}
              />
            )}
            {hasDraftToPersist && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleDiscardDraft}
                disabled={submitting}
                className="text-slate-600"
              >
                {t('study:cardForm.discardDraft')}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={submitting}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button
              type="submit"
              form={CARD_FORM_ID}
              variant="primary"
              size="sm"
              disabled={
                submitting || (isBulkMode && bulkParsed.validRows.length === 0)
              }
            >
              {!isEditing && (
                <PlusIcon className="w-4 h-4" aria-hidden="true" />
              )}
              {submitting
                ? t('common:actions.saving')
                : isEditing
                  ? t('study:cardForm.saveChangesButton')
                  : isBulkMode
                    ? t('study:cardForm.importCardsButton', {
                        count: bulkParsed.validRows.length,
                      })
                    : t('study:cardForm.createCardButton')}
            </Button>
          </div>
        </>
      }
    >
      <form id={CARD_FORM_ID} onSubmit={handleSubmit} className="space-y-4">
        {(errorMessage || errorEntries.length > 0) && (
          <div
            role="alert"
            className="p-3 rounded-control bg-red-50 border border-red-200 text-red-700 text-sm space-y-1"
          >
            {errorMessage && <p className="font-medium">{errorMessage}</p>}
            {errorEntries.length > 0 && (
              <ul className="list-disc pl-5 text-xs space-y-0.5">
                {errorEntries.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Category Selector & Visibility */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">
              {t('study:cardForm.categoryLabel')}
            </span>
            <SegmentedTabs
              size="xs"
              ariaLabel={t('study:cardForm.visibilityLabel')}
              activeTab={isPublic ? 'public' : 'private'}
              onChange={(val) => setIsPublic(val === 'public')}
              tabs={[
                { id: 'public', label: t('study:cardForm.publicOption') },
                { id: 'private', label: t('study:cardForm.privateOption') },
              ]}
            />
          </div>

          <CardTypeSelector
            size="sm"
            value={cardType}
            onChange={(nextType) => {
              setCardType(nextType);
              setFieldErrors({});
            }}
          />
        </div>

        {/* Metadata Row: Target Deck + Lesson + JLPT Level */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
          <div className="sm:col-span-5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-slate-700">
                {t('study:cardForm.targetDeckLabel')}
              </span>
              <button
                type="button"
                onClick={handleToggleNewCourse}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 cursor-pointer"
              >
                {!showNewCourseForm && (
                  <PlusIcon className="w-4 h-4" aria-hidden="true" />
                )}
                {showNewCourseForm
                  ? t('study:cardForm.toggleNewCourseClose')
                  : t('study:cardForm.toggleNewCourseOpen')}
              </button>
            </div>

            {showNewCourseForm ? (
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    ref={newCourseInputRef}
                    type="text"
                    value={newCourseTitle}
                    onChange={(e) => {
                      setNewCourseTitle(e.target.value);
                      if (newCourseError) setNewCourseError('');
                    }}
                    placeholder={t('study:cardForm.newCoursePlaceholder')}
                    aria-label={t('study:cardForm.newCourseAria')}
                    aria-invalid={Boolean(newCourseError)}
                    className={`${BASE_INPUT_CLASS} flex-1 min-w-0 ${
                      newCourseError ? INVALID_INPUT_CLASS : VALID_INPUT_CLASS
                    }`}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={handleCreateCourse}
                    disabled={creatingCourse}
                    className="shrink-0"
                  >
                    {creatingCourse
                      ? t('study:cardForm.creatingCourse')
                      : t('study:cardForm.saveCourseButton')}
                  </Button>
                </div>
                {newCourseError && (
                  <p className="text-xs text-red-600 font-medium">
                    {newCourseError}
                  </p>
                )}
              </div>
            ) : (
              <Dropdown
                id="card-form-course"
                ariaLabel={t('study:cardForm.targetDeckLabel')}
                value={courseId}
                onChange={setCourseId}
                options={courseOptions}
                searchable={courseOptions.length >= 6}
                triggerClassName="w-full min-h-10"
              />
            )}
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="card-form-lesson"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {t('study:cardForm.lessonLabel')}
              {REQUIRED_MARK}
            </label>
            <input
              id="card-form-lesson"
              ref={lessonInputRef}
              type="text"
              value={lesson}
              onChange={(e) => {
                setLesson(e.target.value);
                clearFieldError('lesson');
              }}
              placeholder={t('study:cardForm.lessonPlaceholder')}
              aria-invalid={Boolean(fieldErrors.lesson)}
              className={`${BASE_INPUT_CLASS} ${
                fieldErrors.lesson ? INVALID_INPUT_CLASS : VALID_INPUT_CLASS
              }`}
            />
          </div>

          <div className="sm:col-span-4">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              {t('study:cardForm.levelLabel')}
            </span>
            <SegmentedTabs
              size="sm"
              variant="primary"
              gridColsClass="grid-cols-5 w-full"
              ariaLabel={t('study:cardForm.levelLabel')}
              activeTab={level}
              onChange={setLevel}
              tabs={levelTabs}
            />
          </div>
        </div>

        {isBulkMode ? (
          <div className="space-y-3.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-700">
                  {t('study:cardForm.delimiterLabel')}
                </span>
                <SegmentedTabs
                  size="xs"
                  ariaLabel={t('study:cardForm.delimiterLabel')}
                  activeTab={delimiter}
                  onChange={setDelimiter}
                  tabs={[
                    { id: 'pipe', label: t('study:cardForm.delimiterPipe') },
                    { id: 'tab', label: t('study:cardForm.delimiterTab') },
                    { id: 'comma', label: t('study:cardForm.delimiterComma') },
                  ]}
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-medium tabular-nums">
                {bulkParsed.invalidCount > 0 && (
                  <span className="text-red-600">
                    {t('study:cardForm.bulkInvalidCount', {
                      count: bulkParsed.invalidCount,
                    })}
                    {' · '}
                  </span>
                )}
                <span
                  className={
                    bulkParsed.validRows.length > 0
                      ? 'text-slate-700'
                      : 'text-slate-500'
                  }
                >
                  {t('study:cardForm.bulkReadyCount', {
                    count: bulkParsed.validRows.length,
                  })}
                </span>
              </div>
            </div>

            <Textarea
              ref={bulkTextareaRef}
              variant="surface"
              rows={5}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                clearFieldError('bulkText');
              }}
              placeholder={bulkPlaceholder}
              aria-label={t('study:cardForm.bulkMode')}
              invalid={Boolean(fieldErrors.bulkText)}
              className="font-jp resize-y min-h-[120px]"
            />

            <div className="max-h-56 overflow-y-auto rounded-surface border border-slate-200 bg-white">
              <CommonTable
                embedded
                columns={previewColumns}
                data={bulkParsed.rows}
                getRowKey={(row) => row.lineNumber}
                ariaLabel={t('study:cardForm.bulkMode')}
                renderMobileRow={(row) => (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-jp text-sm font-semibold text-slate-900">
                          {row.frontText || '—'}
                        </span>
                        {row.reading && (
                          <span className="font-jp text-xs text-sky-700">
                            {row.reading}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {row.meaning || '—'}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        row.isValid ? 'text-slate-500' : 'text-red-600'
                      }`}
                    >
                      {row.isValid
                        ? t('study:cardForm.previewValid')
                        : t('study:cardForm.previewMissing')}
                    </span>
                  </div>
                )}
                emptyState={
                  <div className="py-5 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      {t('study:cardForm.bulkEmptyTitle')}
                    </p>
                  </div>
                }
              />
            </div>
          </div>
        ) : (
          <div className="space-y-3.5 pt-1">
            <div>
              <label
                htmlFor="card-form-front"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {t('study:cardForm.frontLabel')}
                {REQUIRED_MARK}
              </label>
              <input
                id="card-form-front"
                ref={frontInputRef}
                type="text"
                value={frontText}
                onChange={(e) => {
                  setFrontText(e.target.value);
                  clearFieldError('frontText');
                }}
                onBlur={handleFrontBlur}
                placeholder={t('study:cardForm.frontPlaceholder')}
                aria-invalid={Boolean(fieldErrors.frontText)}
                className={`${BASE_INPUT_CLASS} font-jp text-base ${
                  fieldErrors.frontText ? INVALID_INPUT_CLASS : VALID_INPUT_CLASS
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="card-form-meaning"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {t('study:cardForm.meaningLabel')}
                {REQUIRED_MARK}
              </label>
              <input
                id="card-form-meaning"
                ref={meaningInputRef}
                type="text"
                value={meaning}
                onChange={(e) => {
                  setMeaning(e.target.value);
                  clearFieldError('meaning');
                }}
                placeholder={t('study:cardForm.meaningPlaceholder')}
                aria-invalid={Boolean(fieldErrors.meaning)}
                className={`${BASE_INPUT_CLASS} ${
                  fieldErrors.meaning ? INVALID_INPUT_CLASS : VALID_INPUT_CLASS
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="card-form-usage-notes"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {t('study:cardForm.usageNotesLabel')}
              </label>
              <Textarea
                id="card-form-usage-notes"
                rows={2}
                value={usageNotes}
                onChange={(e) => setUsageNotes(e.target.value)}
                placeholder={t('study:cardForm.usageNotesPlaceholder')}
                className="resize-y"
              />
            </div>

            <CollapsibleSection
              title={
                showAdvanced
                  ? t('study:cardForm.hideAdvancedDetails')
                  : t('study:cardForm.showAdvancedDetails')
              }
              expanded={showAdvanced}
              onToggle={() => setShowAdvanced((prev) => !prev)}
              hasIndicator={hasAdvancedValues}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="card-form-reading"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t('study:cardForm.readingLabel')}
                    </label>
                    <input
                      id="card-form-reading"
                      type="text"
                      value={reading}
                      onChange={(e) => setReading(e.target.value)}
                      placeholder={t('study:cardForm.readingPlaceholder')}
                      className={`${BASE_INPUT_CLASS} font-jp ${VALID_INPUT_CLASS}`}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="card-form-conjugation"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {conjugationLabel}
                    </label>
                    <input
                      id="card-form-conjugation"
                      type="text"
                      value={conjugation}
                      onChange={(e) => setConjugation(e.target.value)}
                      placeholder={t('study:cardForm.conjugationPlaceholder')}
                      className={`${BASE_INPUT_CLASS} ${VALID_INPUT_CLASS}`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="card-form-examples"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t('study:cardForm.examplesLabel')}
                  </label>
                  <Textarea
                    id="card-form-examples"
                    rows={2}
                    value={examples}
                    onChange={(e) => setExamples(e.target.value)}
                    placeholder={t('study:cardForm.examplesPlaceholder')}
                    className="font-jp resize-y"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600">
                      {t('study:cardForm.contentLanguageLabel')}
                    </span>
                    <SegmentedTabs
                      size="xs"
                      ariaLabel={t('study:cardForm.contentLanguageLabel')}
                      activeTab={contentLang}
                      onChange={setContentLang}
                      tabs={[
                        { id: 'vi', label: 'Tiếng Việt' },
                        { id: 'en', label: 'English' },
                      ]}
                    />
                  </div>

                  {contentLang === 'en' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="card-form-meaning-en"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            {t('study:cardForm.meaningEnLabel')}
                          </label>
                          <input
                            id="card-form-meaning-en"
                            type="text"
                            value={meaningEn}
                            onChange={(e) => setMeaningEn(e.target.value)}
                            placeholder={t(
                              'study:cardForm.meaningEnPlaceholder'
                            )}
                            className={`${BASE_INPUT_CLASS} ${VALID_INPUT_CLASS}`}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="card-form-conjugation-en"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            {t('study:cardForm.conjugationEnLabel')}
                          </label>
                          <input
                            id="card-form-conjugation-en"
                            type="text"
                            value={conjugationEn}
                            onChange={(e) => setConjugationEn(e.target.value)}
                            placeholder={t(
                              'study:cardForm.conjugationEnPlaceholder'
                            )}
                            className={`${BASE_INPUT_CLASS} ${VALID_INPUT_CLASS}`}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="card-form-usage-en"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {t('study:cardForm.usageNotesEnLabel')}
                        </label>
                        <Textarea
                          id="card-form-usage-en"
                          rows={2}
                          value={usageNotesEn}
                          onChange={(e) => setUsageNotesEn(e.target.value)}
                          placeholder={t(
                            'study:cardForm.usageNotesEnPlaceholder'
                          )}
                          className="resize-y"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="card-form-examples-en"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {t('study:cardForm.examplesEnLabel')}
                        </label>
                        <Textarea
                          id="card-form-examples-en"
                          rows={2}
                          value={examplesEn}
                          onChange={(e) => setExamplesEn(e.target.value)}
                          placeholder={t(
                            'study:cardForm.examplesEnPlaceholder'
                          )}
                          className="resize-y"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CollapsibleSection>

            <FlashcardPreview card={previewCard} />
          </div>
        )}

        {isEditing && courseId && (
          <div className="p-3.5 rounded-surface border border-slate-200 bg-slate-50/70">
            <Checkbox
              checked={updateAllInCourse}
              onChange={(e) => setUpdateAllInCourse(e.target.checked)}
              label={t('study:cardForm.bulkUpdateCourseLabel')}
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
