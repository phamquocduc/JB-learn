import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PencilSquareIcon,
  TrashIcon,
  AdjustmentsHorizontalIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  EyeSlashIcon,
  XMarkIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import CommonTable from './ui/CommonTable';
import Card from './ui/Card';
import { Button } from './common';
import Badge from './ui/Badge';
import Checkbox from './ui/Checkbox';
import RubyText from './ui/RubyText';
import AudioPlayer from './ui/AudioPlayer';
import EmptyState from './ui/EmptyState';
import { useToast } from '../context/useToast';
import {
  getStudyStatusLabel,
  getEffectiveCardStatus,
  extractCardFields,
  getFillTarget,
  checkFillAnswer,
} from '../constants/cards';
import { isCardDue } from '../services/ankiScheduler';
import {
  exportTableToCsv,
  exportTableToExcel,
  exportTableToPdf,
} from '../utils/tableExport';

const TABLE_CONFIG_STORAGE_KEY = 'jb_table_column_config_v2';

const FILLABLE_COLUMN_KEYS = ['word', 'reading', 'meaning', 'hanVietOrConj'];
const TOGGLEABLE_COLUMN_KEYS = ['lesson', 'notes', 'status', 'actions'];

const DEFAULT_TABLE_CONFIG = {
  preset: 'lookup',
  showFurigana: true,
  columns: {
    lesson: 'show',
    word: 'show',
    reading: 'show',
    meaning: 'show',
    hanVietOrConj: 'show',
    notes: 'hide',
    status: 'show',
    actions: 'show',
  },
};

const PRESET_DEFINITIONS = [
  {
    id: 'lookup',
    labelKey: 'study:table.presets.lookup',
    showFurigana: true,
    modes: {
      word: 'show',
      reading: 'show',
      meaning: 'show',
      hanVietOrConj: 'show',
      status: 'show',
      actions: 'show',
    },
  },
  {
    id: 'kanjiToReading',
    labelKey: 'study:table.presets.kanjiToReading',
    showFurigana: false,
    modes: {
      word: 'show',
      reading: 'fill',
      meaning: 'show',
      hanVietOrConj: 'show',
      status: 'hide',
      actions: 'hide',
    },
  },
  {
    id: 'fillWord',
    labelKey: 'study:table.presets.fillWord',
    showFurigana: false,
    modes: {
      word: 'fill',
      reading: 'show',
      meaning: 'show',
      hanVietOrConj: 'show',
      status: 'hide',
      actions: 'hide',
    },
  },
  {
    id: 'vocabToMeaning',
    labelKey: 'study:table.presets.vocabToMeaning',
    showFurigana: true,
    modes: {
      word: 'show',
      reading: 'show',
      meaning: 'fill',
      hanVietOrConj: 'show',
      status: 'hide',
      actions: 'hide',
    },
  },
];

function resolveActivePreset(columns) {
  const fills = FILLABLE_COLUMN_KEYS.filter((k) => columns?.[k] === 'fill');
  if (fills.length === 0) return 'lookup';
  if (fills.length === 1) {
    if (fills[0] === 'reading') return 'kanjiToReading';
    if (fills[0] === 'word') return 'fillWord';
    if (fills[0] === 'meaning') return 'vocabToMeaning';
  }
  return 'custom';
}

function loadSavedTableConfig() {
  if (typeof window === 'undefined') return DEFAULT_TABLE_CONFIG;
  try {
    const raw = window.localStorage.getItem(TABLE_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_TABLE_CONFIG;
    const parsed = JSON.parse(raw);
    const nextCols = { ...DEFAULT_TABLE_CONFIG.columns };
    for (const key of FILLABLE_COLUMN_KEYS) {
      const val = parsed?.columns?.[key];
      if (val === 'show' || val === 'fill' || val === 'hide') {
        nextCols[key] = val;
      }
    }
    for (const key of TOGGLEABLE_COLUMN_KEYS) {
      const val = parsed?.columns?.[key];
      if (val === 'show' || val === 'hide') {
        nextCols[key] = val;
      }
    }
    return {
      preset: resolveActivePreset(nextCols),
      showFurigana:
        typeof parsed?.showFurigana === 'boolean' ? parsed.showFurigana : true,
      columns: nextCols,
    };
  } catch {
    return DEFAULT_TABLE_CONFIG;
  }
}

export default function TableView({
  cards = [],
  statusMap = {},
  srsMap = {},
  onSelectCard,
  onEditCard,
  onDeleteCard,
  pageSize = 30,
  onLoadMore,
  hasMore,
  loadingMore = false,
  onFetchAllCards,
}) {
  const { t } = useTranslation(['study', 'common']);
  const { showToast } = useToast();

  const [config, setConfig] = useState(loadSavedTableConfig);
  const [answers, setAnswers] = useState({});
  const [checkedCells, setCheckedCells] = useState({});
  const [revealedCells, setRevealedCells] = useState({});

  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportWorksheet, setExportWorksheet] = useState(true);
  const [exporting, setExporting] = useState(false);

  const modeWrapRef = useRef(null);
  const configWrapRef = useRef(null);
  const exportWrapRef = useRef(null);
  const inputRefs = useRef(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(TABLE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    if (!isModeMenuOpen && !isConfigOpen && !isExportOpen) return undefined;
    const handlePointerDown = (e) => {
      if (
        isModeMenuOpen &&
        modeWrapRef.current &&
        !modeWrapRef.current.contains(e.target)
      ) {
        setIsModeMenuOpen(false);
      }
      if (
        isConfigOpen &&
        configWrapRef.current &&
        !configWrapRef.current.contains(e.target)
      ) {
        setIsConfigOpen(false);
      }
      if (
        isExportOpen &&
        exportWrapRef.current &&
        !exportWrapRef.current.contains(e.target)
      ) {
        setIsExportOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsModeMenuOpen(false);
        setIsConfigOpen(false);
        setIsExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModeMenuOpen, isConfigOpen, isExportOpen]);

  const fillColumnKeys = useMemo(
    () => FILLABLE_COLUMN_KEYS.filter((key) => config.columns[key] === 'fill'),
    [config.columns]
  );
  const hasFillColumns = fillColumnKeys.length > 0;

  const activePresetId = useMemo(
    () => resolveActivePreset(config.columns),
    [config.columns]
  );

  const applyPreset = (presetDef) => {
    setConfig((prev) => ({
      ...prev,
      preset: presetDef.id,
      showFurigana: presetDef.showFurigana,
      columns: {
        ...prev.columns,
        ...presetDef.modes,
      },
    }));
    setCheckedCells({});
    setRevealedCells({});
  };

  const setColumnMode = useCallback((colKey, nextMode) => {
    setConfig((prev) => {
      const hadFillBefore = FILLABLE_COLUMN_KEYS.some(
        (k) => prev.columns[k] === 'fill'
      );
      const nextCols = {
        ...prev.columns,
        [colKey]: nextMode,
      };
      if (FILLABLE_COLUMN_KEYS.includes(colKey)) {
        const hasFillAfter = FILLABLE_COLUMN_KEYS.some(
          (k) => nextCols[k] === 'fill'
        );
        if (!hadFillBefore && hasFillAfter) {
          nextCols.status = 'hide';
          nextCols.actions = 'hide';
        } else if (hadFillBefore && !hasFillAfter) {
          nextCols.status = 'show';
          nextCols.actions = 'show';
        }
      }
      return {
        ...prev,
        preset: resolveActivePreset(nextCols),
        columns: nextCols,
      };
    });
  }, []);

  const resetColumnConfig = () => {
    setConfig(DEFAULT_TABLE_CONFIG);
    setCheckedCells({});
    setRevealedCells({});
  };

  const handleAnswerChange = useCallback((cardId, colKey, value) => {
    const cellKey = `${cardId}:${colKey}`;
    setAnswers((prev) => ({ ...prev, [cellKey]: value }));
    setCheckedCells((prev) => {
      if (!prev[cellKey]) return prev;
      const next = { ...prev };
      delete next[cellKey];
      return next;
    });
  }, []);

  const toggleRevealCell = useCallback((cardId, colKey) => {
    const cellKey = `${cardId}:${colKey}`;
    setRevealedCells((prev) => ({ ...prev, [cellKey]: !prev[cellKey] }));
  }, []);

  const handleCheckAll = () => {
    const nextChecked = {};
    for (const card of cards) {
      for (const colKey of fillColumnKeys) {
        if (getFillTarget(card, colKey).hasTarget) {
          nextChecked[`${card.id}:${colKey}`] = true;
        }
      }
    }
    setCheckedCells(nextChecked);
  };

  const handleResetFill = () => {
    setAnswers({});
    setCheckedCells({});
    setRevealedCells({});
  };

  const focusNextFillInput = useCallback(
    (currentRowIdx, currentColKey) => {
      const startColIdx = fillColumnKeys.indexOf(currentColKey);
      for (let r = currentRowIdx; r < cards.length; r += 1) {
        const cStart = r === currentRowIdx ? startColIdx + 1 : 0;
        for (let c = cStart; c < fillColumnKeys.length; c += 1) {
          const nextKey = fillColumnKeys[c];
          if (getFillTarget(cards[r], nextKey).hasTarget) {
            const el = inputRefs.current.get(`${r}:${nextKey}`);
            if (el) {
              el.focus();
              return;
            }
          }
        }
      }
    },
    [cards, fillColumnKeys]
  );

  const handleFillKeyDown = useCallback(
    (e, rowIdx, colKey, cardId) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        setCheckedCells((prev) => ({
          ...prev,
          [`${cardId}:${colKey}`]: true,
        }));
        focusNextFillInput(rowIdx, colKey);
      }
    },
    [focusNextFillInput]
  );

  const fillScore = useMemo(() => {
    if (!hasFillColumns) return { correct: 0, total: 0 };
    let total = 0;
    let correct = 0;
    for (const card of cards) {
      for (const colKey of fillColumnKeys) {
        const target = getFillTarget(card, colKey);
        if (!target.hasTarget) continue;
        total += 1;
        const cellKey = `${card.id}:${colKey}`;
        if (checkedCells[cellKey]) {
          const res = checkFillAnswer(card, colKey, answers[cellKey] || '');
          if (res.isCorrect) correct += 1;
        }
      }
    }
    return { correct, total };
  }, [hasFillColumns, cards, fillColumnKeys, checkedCells, answers]);

  const getCardMeta = (card) => {
    const fields = extractCardFields(card);
    const cardSrs = srsMap[String(card.id)] || null;
    const status = statusMap[String(card.id)] || cardSrs?.status || 'unseen';
    const displayStatus = getEffectiveCardStatus(status, cardSrs);
    const isDue = Boolean(
      cardSrs &&
        cardSrs.state !== 'new' &&
        (cardSrs.is_due || isCardDue(cardSrs))
    );
    const canEdit = Boolean(card.can_edit ?? (card.can_manage || card.is_owner));
    const canDelete = Boolean(
      card.can_delete ?? (card.can_manage || card.is_owner)
    );

    return {
      fields,
      frontText: fields.rawFront,
      speakText: fields.cleanWord || fields.rawFront,
      reading: fields.reading,
      cardSrs,
      displayStatus,
      isDue,
      canEdit,
      canDelete,
    };
  };

  const renderFillInput = (card, rowIdx, colKey, fields) => {
    const target = getFillTarget(card, colKey);
    if (!target.hasTarget) {
      return <div className="h-8 flex items-center text-slate-400">—</div>;
    }

    const cellKey = `${card.id}:${colKey}`;
    const value = answers[cellKey] ?? '';
    const isChecked = Boolean(checkedCells[cellKey]);
    const isRevealed = Boolean(revealedCells[cellKey]);
    const result = isChecked ? checkFillAnswer(card, colKey, value) : null;
    const isJpCol = colKey === 'word' || colKey === 'reading';

    let stateCls =
      'border-slate-200 bg-white hover:border-slate-300 text-slate-900 focus:border-sky-700';
    if (isChecked) {
      stateCls = result?.isCorrect
        ? 'border-emerald-500 bg-emerald-50/60 text-emerald-900 focus:border-emerald-600'
        : 'border-red-400 bg-red-50/60 text-red-900 focus:border-red-600';
    }

    const colLabel = t(`study:table.columns.${colKey}`);
    const showExpected = isRevealed || (isChecked && !result?.isCorrect);

    return (
      <div
        className="flex items-center gap-1.5 h-8 w-full min-w-0 sm:min-w-[160px]"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={(el) => {
            const refKey = `${rowIdx}:${colKey}`;
            if (el) inputRefs.current.set(refKey, el);
            else inputRefs.current.delete(refKey);
          }}
          type="text"
          value={value}
          placeholder={t('study:table.fill.placeholder')}
          aria-label={`${colLabel} ${fields.cleanWord || fields.rawFront}`}
          onChange={(e) => handleAnswerChange(card.id, colKey, e.target.value)}
          onKeyDown={(e) => handleFillKeyDown(e, rowIdx, colKey, card.id)}
          className={`flex-1 min-w-[96px] h-8 px-2.5 text-xs sm:text-sm rounded-control border transition-colors duration-150 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
            isJpCol ? 'font-jp' : ''
          } ${stateCls}`}
        />

        {showExpected && (
          <span
            title={target.expected}
            aria-live="polite"
            className={`h-8 px-2.5 max-w-[45%] shrink-0 inline-flex items-center rounded-control border text-xs font-medium truncate ${
              isJpCol ? 'font-jp' : ''
            } ${
              isChecked && !result?.isCorrect
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-sky-200 bg-sky-50 text-sky-800'
            }`}
          >
            {target.expected}
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleRevealCell(card.id, colKey)}
          aria-label={
            isRevealed
              ? t('study:table.fill.hideAria')
              : t('study:table.fill.revealAria')
          }
          className="w-8 h-8 shrink-0 inline-flex items-center justify-center rounded-control border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 transition-colors duration-150 cursor-pointer"
        >
          {isRevealed ? (
            <EyeSlashIcon className="w-4 h-4" aria-hidden="true" />
          ) : (
            <EyeIcon className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    );
  };

  const renderRowActions = (card, meta) => (
    <div
      className="inline-flex items-center justify-end gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      <AudioPlayer text={meta.speakText} compact />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onSelectCard(card)}
      >
        {t('study:table.detailButton')}
      </Button>
      {meta.canEdit && (
        <Button
          variant="secondary"
          size="icon"
          className="sm:w-8 sm:h-8"
          onClick={() => onEditCard(card)}
          aria-label={t('study:table.editAria', { frontText: meta.frontText })}
        >
          <PencilSquareIcon className="w-4 h-4" aria-hidden="true" />
        </Button>
      )}
      {meta.canDelete && (
        <Button
          variant="destructive"
          size="icon"
          className="sm:w-8 sm:h-8"
          onClick={() => onDeleteCard(card)}
          aria-label={t('study:table.deleteAria', { frontText: meta.frontText })}
        >
          <TrashIcon className="w-4 h-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );

  const buildTableColumns = () => {
    const cols = [];

    if (config.columns.lesson !== 'hide') {
      cols.push({
        key: 'lesson',
        header: t('study:table.columns.lesson'),
        headerClassName: 'w-24',
        render: (card) => (
          <Badge variant="lesson">
            {card.lesson || t('study:table.generalLesson')}
          </Badge>
        ),
      });
    }

    if (config.columns.word !== 'hide') {
      cols.push({
        key: 'word',
        header: t('study:table.columns.word'),
        headerClassName: config.columns.word === 'fill' ? 'min-w-48' : 'w-44',
        cellClassName: 'font-semibold text-sm sm:text-base text-slate-900',
        render: (card, rowIdx) => {
          const { fields } = getCardMeta(card);
          if (config.columns.word === 'fill') {
            return renderFillInput(card, rowIdx, 'word', fields);
          }
          return (
            <RubyText
              text={fields.rawFront}
              reading={fields.reading}
              showFurigana={config.showFurigana}
            />
          );
        },
      });
    }

    if (config.columns.reading !== 'hide') {
      cols.push({
        key: 'reading',
        header: t('study:table.columns.reading'),
        headerClassName: config.columns.reading === 'fill' ? 'min-w-44' : 'w-40',
        cellClassName: 'text-sm text-sky-800 font-jp',
        render: (card, rowIdx) => {
          const { fields } = getCardMeta(card);
          if (config.columns.reading === 'fill') {
            return renderFillInput(card, rowIdx, 'reading', fields);
          }
          return fields.reading || '—';
        },
      });
    }

    if (config.columns.meaning !== 'hide') {
      cols.push({
        key: 'meaning',
        header: t('study:table.columns.meaning'),
        headerClassName: config.columns.meaning === 'fill' ? 'min-w-56' : '',
        cellClassName: 'text-sm text-slate-900',
        render: (card, rowIdx) => {
          const { fields } = getCardMeta(card);
          if (config.columns.meaning === 'fill') {
            return renderFillInput(card, rowIdx, 'meaning', fields);
          }
          return fields.meaning || '—';
        },
      });
    }

    if (config.columns.hanVietOrConj !== 'hide') {
      cols.push({
        key: 'hanVietOrConj',
        header: t('study:table.columns.hanVietOrConj'),
        headerClassName:
          config.columns.hanVietOrConj === 'fill' ? 'min-w-44' : 'w-40',
        cellClassName: 'text-sm text-slate-700 font-jp',
        render: (card, rowIdx) => {
          const { fields } = getCardMeta(card);
          if (config.columns.hanVietOrConj === 'fill') {
            return renderFillInput(card, rowIdx, 'hanVietOrConj', fields);
          }
          return fields.hanVietOrConj || '—';
        },
      });
    }

    if (config.columns.notes !== 'hide') {
      cols.push({
        key: 'notes',
        header: t('study:table.columns.notes'),
        headerClassName: 'min-w-52',
        cellClassName: 'text-xs text-slate-600 max-w-xs',
        render: (card) => {
          const { fields } = getCardMeta(card);
          const combined = [fields.usageNotes, fields.examples]
            .filter(Boolean)
            .join(' • ');
          return (
            <span className="line-clamp-2" title={combined}>
              {combined || '—'}
            </span>
          );
        },
      });
    }

    if (config.columns.status !== 'hide') {
      cols.push({
        key: 'status',
        header: t('study:table.columns.status'),
        align: 'center',
        headerClassName: 'w-32',
        render: (card) => {
          const { cardSrs, displayStatus, isDue } = getCardMeta(card);
          return (
            <div className="inline-flex flex-col items-center gap-1">
              <Badge variant={displayStatus}>
                {getStudyStatusLabel(displayStatus)}
              </Badge>
              {cardSrs && cardSrs.state !== 'new' && (
                <span
                  className={`text-[11px] font-medium tabular-nums ${
                    isDue ? 'text-amber-700' : 'text-slate-500'
                  }`}
                >
                  {isDue ? t('study:table.dueBadge') : cardSrs.interval_display}
                </span>
              )}
            </div>
          );
        },
      });
    }

    if (config.columns.actions !== 'hide') {
      cols.push({
        key: 'actions',
        header: t('study:table.columns.actions'),
        align: 'right',
        headerClassName: 'w-40',
        render: (card) => renderRowActions(card, getCardMeta(card)),
      });
    }

    return cols;
  };

  const columns = buildTableColumns();

  const handleExport = async (format) => {
    if (exporting) return;
    setExporting(true);
    try {
      const exportRows =
        typeof onFetchAllCards === 'function' ? await onFetchAllCards() : cards;
      const exportCols = [];

      if (config.columns.lesson !== 'hide') {
        exportCols.push({
          key: 'lesson',
          exportHeader: t('study:table.columns.lesson'),
          isFill: false,
          getExportValue: (c) => c.lesson || t('study:table.generalLesson'),
        });
      }
      if (config.columns.word !== 'hide') {
        exportCols.push({
          key: 'word',
          exportHeader: t('study:table.columns.word'),
          isFill: config.columns.word === 'fill',
          getExportValue: (c) => {
            const f = extractCardFields(c);
            return f.cleanWord || f.rawFront;
          },
        });
      }
      if (config.columns.reading !== 'hide') {
        exportCols.push({
          key: 'reading',
          exportHeader: t('study:table.columns.reading'),
          isFill: config.columns.reading === 'fill',
          getExportValue: (c) => extractCardFields(c).reading,
        });
      }
      if (config.columns.meaning !== 'hide') {
        exportCols.push({
          key: 'meaning',
          exportHeader: t('study:table.columns.meaning'),
          isFill: config.columns.meaning === 'fill',
          getExportValue: (c) => extractCardFields(c).meaning,
        });
      }
      if (config.columns.hanVietOrConj !== 'hide') {
        exportCols.push({
          key: 'hanVietOrConj',
          exportHeader: t('study:table.columns.hanVietOrConj'),
          isFill: config.columns.hanVietOrConj === 'fill',
          getExportValue: (c) => extractCardFields(c).hanVietOrConj,
        });
      }
      if (config.columns.notes !== 'hide') {
        exportCols.push({
          key: 'notes',
          exportHeader: t('study:table.columns.notes'),
          isFill: false,
          getExportValue: (c) => {
            const f = extractCardFields(c);
            return [f.usageNotes, f.examples].filter(Boolean).join('\n');
          },
        });
      }
      if (config.columns.status !== 'hide') {
        exportCols.push({
          key: 'status',
          exportHeader: t('study:table.columns.status'),
          isFill: false,
          getExportValue: (c) => {
            const meta = getCardMeta(c);
            return getStudyStatusLabel(meta.displayStatus);
          },
        });
      }

      const worksheetMode = hasFillColumns && exportWorksheet;
      const dateSlug = new Date().toISOString().slice(0, 10);

      if (format === 'csv') {
        exportTableToCsv({
          rows: exportRows,
          columns: exportCols,
          worksheetMode,
          filename: `jlpt-cards-${dateSlug}.csv`,
        });
      } else if (format === 'excel') {
        exportTableToExcel({
          rows: exportRows,
          columns: exportCols,
          worksheetMode,
          filename: `jlpt-cards-${dateSlug}.xlsx`,
        });
      } else if (format === 'pdf') {
        exportTableToPdf({
          rows: exportRows,
          columns: exportCols,
          worksheetMode,
          title: t('study:table.ariaLabel'),
        });
      }

      setIsExportOpen(false);
      showToast(t('study:table.toolbar.exportSuccess'), 'success');
    } catch {
      showToast(t('study:table.toolbar.exportError'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const renderColumnConfigContent = () => (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {FILLABLE_COLUMN_KEYS.map((colKey) => {
          const currentMode = config.columns[colKey];
          return (
            <div
              key={colKey}
              className="flex items-center justify-between gap-2 text-xs sm:text-sm"
            >
              <span className="font-medium text-slate-700 truncate">
                {t(`study:table.columns.${colKey}`)}
              </span>
              <div className="inline-flex bg-slate-100 border border-slate-200 p-0.5 rounded-control gap-0.5 shrink-0">
                {['show', 'fill', 'hide'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setColumnMode(colKey, mode)}
                    className={`px-2 py-1 text-xs font-medium rounded-control transition-colors duration-150 cursor-pointer ${
                      currentMode === mode
                        ? 'bg-primary text-primary-contrast'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {t(`study:table.columnMode.${mode}`)}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-2.5 border-t border-slate-200 flex flex-col gap-2">
        <Checkbox
          id="table-cfg-furigana"
          checked={config.showFurigana}
          onChange={(e) =>
            setConfig((prev) => ({
              ...prev,
              showFurigana: e.target.checked,
            }))
          }
          label={t('study:table.toolbar.showFurigana')}
        />
      </div>

      <div className="pt-2.5 border-t border-slate-200 grid grid-cols-2 gap-2">
        {TOGGLEABLE_COLUMN_KEYS.map((colKey) => (
          <Checkbox
            key={colKey}
            id={`table-cfg-${colKey}`}
            checked={config.columns[colKey] !== 'hide'}
            onChange={(e) =>
              setColumnMode(colKey, e.target.checked ? 'show' : 'hide')
            }
            label={t(`study:table.columns.${colKey}`)}
          />
        ))}
      </div>

      <div className="pt-2.5 border-t border-slate-200 flex items-center justify-end">
        <Button variant="secondary" size="sm" onClick={resetColumnConfig}>
          {t('study:table.toolbar.resetColumns')}
        </Button>
      </div>
    </div>
  );

  const activePresetLabel = useMemo(() => {
    const matched = PRESET_DEFINITIONS.find((p) => p.id === activePresetId);
    return matched ? t(matched.labelKey) : t('study:table.presets.custom');
  }, [activePresetId, t]);

  const renderFillActionGroup = () => (
    <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
      <span className="text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
        {t('study:table.toolbar.scoreBadge', {
          correct: fillScore.correct,
          total: fillScore.total,
        })}
      </span>

      <div className="inline-flex items-center h-8 rounded-control border border-slate-300 bg-white divide-x divide-slate-200 shrink-0">
        <button
          type="button"
          onClick={handleResetFill}
          className="h-full px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-l-[6px] transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          {t('study:table.toolbar.resetFill')}
        </button>
        <button
          type="button"
          onClick={handleCheckAll}
          className="-my-px -mr-px h-8 px-3 text-xs font-semibold bg-primary hover:bg-primary-hover active:bg-primary-active text-primary-contrast border border-primary rounded-r-control transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          {t('study:table.toolbar.checkAll')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Compact Group Action Toolbar */}
      <Card className="p-2 sm:p-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap xl:flex-nowrap">
          {/* Mobile (< 640px): Compact Mode Dropdown */}
          <div ref={modeWrapRef} className="relative flex-1 min-w-0 sm:hidden">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isModeMenuOpen}
              aria-label={t('study:table.presets.modeSelectAria')}
              onClick={() => {
                setIsConfigOpen(false);
                setIsExportOpen(false);
                setIsModeMenuOpen((prev) => !prev);
              }}
              className="w-full h-8 px-2.5 rounded-control border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-900 flex items-center justify-between gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              <span className="truncate">{activePresetLabel}</span>
              <ChevronDownIcon
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                  isModeMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isModeMenuOpen && (
              <div
                role="listbox"
                aria-label={t('study:table.presets.modeSelectAria')}
                className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-surface shadow-sm p-1 z-30 flex flex-col gap-0.5"
              >
                {PRESET_DEFINITIONS.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => {
                        applyPreset(preset);
                        setIsModeMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 text-xs font-medium rounded-control transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-primary text-primary-contrast'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {t(preset.labelKey)}
                    </button>
                  );
                })}
                {activePresetId === 'custom' && (
                  <button
                    type="button"
                    role="option"
                    aria-selected="true"
                    onClick={() => {
                      setIsModeMenuOpen(false);
                      setIsConfigOpen(true);
                    }}
                    className="w-full text-left px-2.5 py-2 text-xs font-medium rounded-control bg-primary text-primary-contrast cursor-pointer"
                  >
                    {t('study:table.presets.custom')}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Desktop / Tablet (sm+): Inline Preset Segmented Tabs */}
          <div
            role="group"
            aria-label={t('study:table.ariaLabel')}
            className="hidden sm:inline-flex items-center gap-0.5 bg-slate-100 border border-slate-200 p-0.5 rounded-control shrink-0"
          >
            {PRESET_DEFINITIONS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => applyPreset(preset)}
                  className={`inline-flex items-center justify-center h-7 px-2.5 text-xs font-medium rounded-control transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-primary text-primary-contrast'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  {t(preset.labelKey)}
                </button>
              );
            })}
            {activePresetId === 'custom' && (
              <button
                type="button"
                aria-pressed="true"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => setIsConfigOpen((prev) => !prev)}
                className="inline-flex items-center justify-center h-7 px-2.5 text-xs font-medium rounded-control bg-primary text-primary-contrast cursor-pointer whitespace-nowrap"
              >
                {t('study:table.presets.custom')}
              </button>
            )}
          </div>

          {/* Right Controls: Desktop Fill Group + Unified Utility Group (Columns | Export) */}
          <div className="flex items-center gap-2 shrink-0 sm:ml-auto">
            {hasFillColumns && (
              <div className="hidden sm:flex">{renderFillActionGroup()}</div>
            )}

            <div className="inline-flex items-center h-8 rounded-control border border-slate-300 bg-white divide-x divide-slate-200">
              {/* Column Configuration Trigger */}
              <div ref={configWrapRef} className="relative h-full">
                <button
                  type="button"
                  onClick={() => {
                    setIsModeMenuOpen(false);
                    setIsExportOpen(false);
                    setIsConfigOpen((prev) => !prev);
                  }}
                  aria-expanded={isConfigOpen}
                  aria-label={t('study:table.toolbar.columnsConfig')}
                  className="h-full w-9 sm:w-auto sm:px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-l-[6px] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  <AdjustmentsHorizontalIcon className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {t('study:table.toolbar.columnsConfig')}
                  </span>
                </button>

                {isConfigOpen && (
                  <>
                    {/* Desktop Popover */}
                    <div className="hidden sm:block absolute right-0 top-full mt-1.5 w-80 bg-white border border-slate-200 rounded-surface shadow-sm p-3.5 z-30">
                      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200">
                        <span className="text-xs font-semibold text-slate-900">
                          {t('study:table.toolbar.columnsConfigTitle')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsConfigOpen(false)}
                          aria-label={t('study:table.toolbar.closeConfigAria')}
                          className="p-1 text-slate-500 hover:text-slate-900 rounded-control cursor-pointer"
                        >
                          <XMarkIcon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                      {renderColumnConfigContent()}
                    </div>

                    {/* Mobile Bottom Sheet */}
                    <div
                      className="sm:hidden fixed inset-0 bg-slate-900/40 z-50 flex items-end"
                      onClick={() => setIsConfigOpen(false)}
                    >
                      <div
                        className="w-full bg-white border-t border-slate-200 rounded-t-surface shadow-sm max-h-[85vh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex justify-center pt-2.5 pb-1">
                          <span className="w-10 h-1 rounded-full bg-slate-300" />
                        </div>
                        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-900">
                            {t('study:table.toolbar.columnsConfigTitle')}
                          </span>
                          <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => setIsConfigOpen(false)}
                            aria-label={t('study:table.toolbar.closeConfigAria')}
                          >
                            <XMarkIcon className="w-5 h-5" aria-hidden="true" />
                          </Button>
                        </div>
                        <div className="p-4 overflow-y-auto">
                          {renderColumnConfigContent()}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Export Trigger */}
              <div ref={exportWrapRef} className="relative h-full">
                <button
                  type="button"
                  disabled={exporting || cards.length === 0}
                  onClick={() => {
                    setIsModeMenuOpen(false);
                    setIsConfigOpen(false);
                    setIsExportOpen((prev) => !prev);
                  }}
                  aria-expanded={isExportOpen}
                  aria-label={t('study:table.toolbar.export')}
                  className="h-full w-9 sm:w-auto sm:px-2.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-r-[6px] transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <ArrowDownTrayIcon className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {exporting
                      ? t('study:table.toolbar.exporting')
                      : t('study:table.toolbar.export')}
                  </span>
                </button>

                {isExportOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-60 bg-white border border-slate-200 rounded-surface shadow-sm p-2 z-30 flex flex-col gap-1">
                    {hasFillColumns && (
                      <div className="px-2 py-2 border-b border-slate-200 mb-1">
                        <Checkbox
                          id="table-export-worksheet"
                          checked={exportWorksheet}
                          onChange={(e) => setExportWorksheet(e.target.checked)}
                          label={t('study:table.toolbar.exportWorksheet')}
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => handleExport('csv')}
                      className="w-full text-left px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-control transition-colors duration-150 cursor-pointer"
                    >
                      {t('study:table.toolbar.exportCsv')}
                    </button>
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => handleExport('excel')}
                      className="w-full text-left px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-control transition-colors duration-150 cursor-pointer"
                    >
                      {t('study:table.toolbar.exportExcel')}
                    </button>
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => handleExport('pdf')}
                      className="w-full text-left px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-control transition-colors duration-150 cursor-pointer"
                    >
                      {t('study:table.toolbar.exportPdf')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile (< 640px) Compact Fill Action Row */}
        {hasFillColumns && (
          <div className="sm:hidden pt-2 border-t border-slate-200">
            {renderFillActionGroup()}
          </div>
        )}
      </Card>

      <CommonTable
        columns={columns}
        data={cards}
        getRowKey={(card, idx) => card.id || card.front_text || card.grammar || idx}
        onRowClick={hasFillColumns ? undefined : onSelectCard}
        infiniteScroll
        pageSize={pageSize}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        loadingMore={loadingMore}
        mobileRowClassName="flex flex-col gap-2.5"
        renderMobileRow={(card, rowIdx) => {
          const meta = getCardMeta(card);
          const { fields } = meta;
          return (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  {config.columns.word !== 'hide' &&
                    (config.columns.word === 'fill' ? (
                      renderFillInput(card, rowIdx, 'word', fields)
                    ) : (
                      <div className="font-semibold text-base text-slate-900">
                        <RubyText
                          text={fields.rawFront}
                          reading={fields.reading}
                          showFurigana={config.showFurigana}
                        />
                      </div>
                    ))}

                  {config.columns.reading !== 'hide' &&
                    (config.columns.reading === 'fill' ? (
                      renderFillInput(card, rowIdx, 'reading', fields)
                    ) : fields.reading ? (
                      <span className="text-xs text-sky-800 font-jp">
                        {fields.reading}
                      </span>
                    ) : null)}

                  {config.columns.meaning !== 'hide' &&
                    (config.columns.meaning === 'fill' ? (
                      renderFillInput(card, rowIdx, 'meaning', fields)
                    ) : (
                      <span className="text-sm text-slate-700">
                        {fields.meaning}
                      </span>
                    ))}

                  {config.columns.hanVietOrConj !== 'hide' &&
                    (config.columns.hanVietOrConj === 'fill' ? (
                      renderFillInput(card, rowIdx, 'hanVietOrConj', fields)
                    ) : fields.hanVietOrConj ? (
                      <span className="text-xs text-slate-600 font-jp">
                        {fields.hanVietOrConj}
                      </span>
                    ) : null)}

                  {config.columns.notes !== 'hide' &&
                    (fields.usageNotes || fields.examples) && (
                      <span className="text-xs text-slate-500 line-clamp-2">
                        {[fields.usageNotes, fields.examples]
                          .filter(Boolean)
                          .join(' • ')}
                      </span>
                    )}
                </div>

                {config.columns.status !== 'hide' && (
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={meta.displayStatus}>
                      {getStudyStatusLabel(meta.displayStatus)}
                    </Badge>
                    {meta.cardSrs && meta.cardSrs.state !== 'new' && (
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          meta.isDue ? 'text-amber-700' : 'text-slate-500'
                        }`}
                      >
                        {meta.isDue
                          ? t('study:table.dueBadge')
                          : meta.cardSrs.interval_display}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {(config.columns.lesson !== 'hide' ||
                config.columns.actions !== 'hide') && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <div>
                    {config.columns.lesson !== 'hide' && (
                      <Badge variant="lesson">
                        {card.lesson || t('study:table.generalLesson')}
                      </Badge>
                    )}
                  </div>
                  {config.columns.actions !== 'hide' &&
                    renderRowActions(card, meta)}
                </div>
              )}
            </>
          );
        }}
        emptyState={
          <EmptyState
            title={t('study:flashcard.emptyTitle')}
            description={t('study:flashcard.emptyDesc')}
          />
        }
        ariaLabel={t('study:table.ariaLabel')}
      />
    </div>
  );
}
