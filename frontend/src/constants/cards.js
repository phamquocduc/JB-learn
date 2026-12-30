import i18n from '../i18n';

export const CARD_TYPES = [
  { value: 'grammar', label: 'Ngữ pháp' },
  { value: 'vocabulary', label: 'Từ vựng' },
  { value: 'kanji', label: 'Hán tự' },
];

export const CARD_TYPE_LABELS = {
  grammar: 'Ngữ pháp',
  vocabulary: 'Từ vựng',
  kanji: 'Hán tự',
};

const CARD_TYPE_KEY_MAP = {
  grammar: 'study:types.GRAMMAR',
  vocabulary: 'study:types.VOCAB',
  kanji: 'study:types.KANJI',
};

export function getCardTypeLabel(type) {
  const key = CARD_TYPE_KEY_MAP[type];
  return key ? i18n.t(key) : type || '';
}

export function getCardTypeOptions() {
  return [
    { value: 'grammar', label: i18n.t('study:types.GRAMMAR') },
    { value: 'vocabulary', label: i18n.t('study:types.VOCAB') },
    { value: 'kanji', label: i18n.t('study:types.KANJI') },
  ];
}

export const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

export const JLPT_PILL_OPTIONS = [
  {
    value: 'N5',
    label: 'N5',
    inactiveClassName:
      'bg-emerald-50 text-emerald-800 border-transparent hover:bg-emerald-100/80 font-medium',
  },
  {
    value: 'N4',
    label: 'N4',
    inactiveClassName:
      'bg-teal-50 text-teal-800 border-transparent hover:bg-teal-100/80 font-medium',
  },
  {
    value: 'N3',
    label: 'N3',
    inactiveClassName:
      'bg-blue-50 text-blue-700 border-transparent hover:bg-blue-100/80 font-medium',
  },
  {
    value: 'N2',
    label: 'N2',
    inactiveClassName:
      'bg-violet-50 text-violet-700 border-transparent hover:bg-violet-100/80 font-medium',
  },
  {
    value: 'N1',
    label: 'N1',
    inactiveClassName:
      'bg-rose-50 text-rose-700 border-transparent hover:bg-rose-100/80 font-medium',
  },
];

const YOUTUBE_ID_REGEX =
  /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return '';
  const match = url.trim().match(YOUTUBE_ID_REGEX);
  return match ? match[1] : '';
}

export const STUDY_STATUSES = [
  {
    value: 'learned',
    label: 'Đã học',
    shortDesc: 'Mới làm quen',
  },
  {
    value: 'remembered',
    label: 'Đã nhớ',
    shortDesc: 'Nhớ được ý nghĩa',
  },
  {
    value: 'mastered',
    label: 'Thành thạo',
    shortDesc: 'Nắm vững & phản xạ nhanh',
  },
];

export const ANKI_RATINGS = [
  {
    value: 'again',
    rating: 1,
    status: 'learned',
    label: 'Học lại',
    previewKey: 'again',
    shortcut: '1',
  },
  {
    value: 'learned',
    rating: 2,
    status: 'learned',
    label: 'Đã học',
    previewKey: 'hard',
    shortcut: '2',
  },
  {
    value: 'remembered',
    rating: 3,
    status: 'remembered',
    label: 'Đã nhớ',
    previewKey: 'good',
    shortcut: '3',
  },
  {
    value: 'mastered',
    rating: 4,
    status: 'mastered',
    label: 'Thành thạo',
    previewKey: 'easy',
    shortcut: '4',
  },
];

export function getAnkiRatings() {
  return [
    {
      value: 'again',
      rating: 1,
      status: 'learned',
      label: i18n.t('study:rating.again'),
      previewKey: 'again',
      shortcut: '1',
    },
    {
      value: 'learned',
      rating: 2,
      status: 'learned',
      label: i18n.t('study:rating.hard'),
      previewKey: 'hard',
      shortcut: '2',
    },
    {
      value: 'remembered',
      rating: 3,
      status: 'remembered',
      label: i18n.t('study:rating.good'),
      previewKey: 'good',
      shortcut: '3',
    },
    {
      value: 'mastered',
      rating: 4,
      status: 'mastered',
      label: i18n.t('study:rating.easy'),
      previewKey: 'easy',
      shortcut: '4',
    },
  ];
}

export const STUDY_STATUS_LABELS = {
  unseen: 'Chưa học',
  due: 'Cần ôn tập',
  again: 'Học lại',
  learned: 'Đã học',
  remembered: 'Đã nhớ',
  mastered: 'Thành thạo',
};

const STUDY_STATUS_KEY_MAP = {
  unseen: 'study:studyStatus.NEW',
  due: 'study:studyStatus.DUE',
  again: 'study:rating.again',
  learned: 'study:studyStatus.LEARNED',
  remembered: 'study:studyStatus.REMEMBERED',
  mastered: 'study:studyStatus.MASTERED',
};

export function getStudyStatusLabel(status) {
  const key = STUDY_STATUS_KEY_MAP[status];
  return key ? i18n.t(key) : STUDY_STATUS_LABELS[status] || status || '';
}

export function getStudyStatusOptions() {
  return [
    { value: 'learned', label: i18n.t('study:studyStatus.LEARNED') },
    { value: 'remembered', label: i18n.t('study:studyStatus.REMEMBERED') },
    { value: 'mastered', label: i18n.t('study:studyStatus.MASTERED') },
  ];
}

export const SRS_STATE_LABELS = {
  new: 'Thẻ mới',
  learning: 'Đang học',
  review: 'Ôn tập',
  relearning: 'Học lại',
};

const SRS_STATE_KEY_MAP = {
  new: 'study:srsState.new',
  learning: 'study:srsState.learning',
  review: 'study:srsState.review',
  relearning: 'study:srsState.relearning',
};

export function getSrsStateLabel(state) {
  const key = SRS_STATE_KEY_MAP[state];
  return key ? i18n.t(key) : SRS_STATE_LABELS[state] || state || '';
}

export function getEffectiveCardStatus(status, srsState) {
  if (srsState && srsState.state !== 'new') {
    const rawRating = srsState.last_rating ?? srsState.rating;
    const ratingNum = Number(rawRating);
    if (
      ratingNum === 1 ||
      (srsState.state === 'relearning' && !Number.isFinite(ratingNum))
    ) {
      return 'again';
    }
  }
  return status || srsState?.status || 'unseen';
}

const JP_CHAR_REGEX = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/;
const VD_PREFIX_REGEX = /^(?:VD|Ex|Example)\s*\d*\s*[:：]\s*/i;
const DIEN_GIAI_REGEX = /^(?:Di[ễế]n\s*gi\s*ải|Explanation|Note)\s*[:：]/i;
const DIEN_GIAI_SPLIT_REGEX = /\n\s*(?:Di[ễế]n\s*gi\s*ải|Explanation|Note)\s*[:：]/i;

export function parseExamples(exampleStr) {
  if (!exampleStr) return [];

  // Cut off trailing "Diễn giải:" / "Explanation:" block if present in legacy card data
  const withoutExplanation = exampleStr
    .replace(/<br\s*\/?>/gi, '\n')
    .split(DIEN_GIAI_SPLIT_REGEX)[0];

  const rawLines = withoutExplanation
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !DIEN_GIAI_REGEX.test(line));

  const results = [];
  let currentJp = '';
  let currentVi = '';

  const flushCurrent = () => {
    if (currentJp && currentVi) {
      results.push(`${currentJp} — ${currentVi}`);
    } else if (currentJp) {
      results.push(currentJp);
    } else if (currentVi && results.length === 0) {
      results.push(currentVi);
    }
    currentJp = '';
    currentVi = '';
  };

  let skipUntilNextJp = false;

  for (const rawLine of rawLines) {
    const startsNewVd = VD_PREFIX_REGEX.test(rawLine);
    const cleaned = rawLine.replace(VD_PREFIX_REGEX, '').trim();
    if (!cleaned) continue;

    // Already formatted on a single line: "<JP> — <VI>"
    if (/\s+(?:→|—|-)\s+/.test(cleaned) && JP_CHAR_REGEX.test(cleaned)) {
      flushCurrent();
      skipUntilNextJp = false;
      results.push(cleaned);
      continue;
    }

    // Inline parenthesized translation: "社長はもうお帰りになりました。(Giám đốc đã về rồi.)"
    const parenMatch = cleaned.match(/^(.+?[。！？!?])\s*[（(](.+)[）)]$/);
    if (parenMatch && JP_CHAR_REGEX.test(parenMatch[1])) {
      flushCurrent();
      skipUntilNextJp = false;
      results.push(`${parenMatch[1].trim()} — ${parenMatch[2].trim()}`);
      continue;
    }

    const hasJp = JP_CHAR_REGEX.test(cleaned);
    if (hasJp) {
      if (startsNewVd || currentVi) {
        flushCurrent();
      }
      skipUntilNextJp = false;
      currentJp = currentJp ? `${currentJp}${cleaned}` : cleaned;
    } else {
      // Pure Vietnamese line
      if (skipUntilNextJp) continue;
      if (startsNewVd && (currentJp || results.length > 0)) {
        // Legacy duplicate Vietnamese VD block after an already-translated Japanese example: flush and skip it
        flushCurrent();
        skipUntilNextJp = true;
        continue;
      }
      const viLine = cleaned.replace(/^[（(]|[）)]$/g, '').trim();
      currentVi = currentVi ? `${currentVi} ${viLine}` : viLine;
    }
  }

  flushCurrent();
  return results;
}

const INLINE_RUBY_SPLIT_REGEX =
  /([一-龯々ヶ]+)\s*[（(]([ぁ-んァ-ンー・]+)[）)]/g;
const KANJI_CHAR_REGEX = /[一-龯々ヶ]/;
const PURE_KANA_READING_REGEX = /^[\s\u3040-\u30ffー・,、/]+$/;

/**
 * Splits inline ruby patterns like "片道（かたみち）" into base word and reading.
 */
export function splitInlineReading(rawText) {
  const text = String(rawText || '').trim();
  if (!text) {
    return { cleanWord: '', reading: '', hasInlineReading: false };
  }

  let hasMatch = false;
  const cleanWord = text
    .replace(INLINE_RUBY_SPLIT_REGEX, (_, kanji) => {
      hasMatch = true;
      return kanji;
    })
    .trim();

  if (!hasMatch) {
    return { cleanWord: text, reading: '', hasInlineReading: false };
  }

  const reading = text
    .replace(INLINE_RUBY_SPLIT_REGEX, (_, __, kana) => kana)
    .trim();

  return { cleanWord, reading, hasInlineReading: true };
}

/**
 * Extracts normalized front/back fields from any card, maintaining backward
 * compatibility with legacy cards that embed readings or Han-Viet in front_text/conjugation.
 */
export function extractCardFields(card) {
  if (!card) {
    return {
      rawFront: '',
      cleanWord: '',
      reading: '',
      hanViet: '',
      conjugation: '',
      hanVietOrConj: '',
      meaning: '',
      usageNotes: '',
      examples: '',
      hasKanji: false,
    };
  }

  const rawFront = String(card.front_text || card.grammar || '').trim();
  const { cleanWord, reading: inlineReading } = splitInlineReading(rawFront);
  const extra =
    card.extra_data && typeof card.extra_data === 'object'
      ? card.extra_data
      : {};
  const conjugation = String(card.conjugation || '').trim();
  const cardType = card.card_type || '';

  let reading = String(extra.reading || '').trim();
  if (!reading && inlineReading) {
    reading = inlineReading;
  }

  let hanViet = String(extra.han_viet || '').trim();

  if (cardType === 'kanji' && conjugation) {
    if (conjugation.includes('•')) {
      const parts = conjugation.split('•').map((p) => p.trim());
      if (!reading && parts[0]) reading = parts[0];
      if (!hanViet && parts[1]) hanViet = parts[1];
    } else if (!reading && PURE_KANA_READING_REGEX.test(conjugation)) {
      reading = conjugation;
    } else if (!hanViet && !JP_CHAR_REGEX.test(conjugation)) {
      hanViet = conjugation;
    }
  }

  const hanVietOrConj =
    cardType === 'kanji'
      ? hanViet ||
        (!PURE_KANA_READING_REGEX.test(conjugation) && conjugation !== reading
          ? conjugation
          : '')
      : conjugation;

  return {
    rawFront,
    cleanWord: cleanWord || rawFront,
    reading,
    hanViet,
    conjugation,
    hanVietOrConj,
    meaning: String(card.meaning || '').trim(),
    usageNotes: String(card.usage_notes || '').trim(),
    examples: String(card.examples || '').trim(),
    hasKanji: KANJI_CHAR_REGEX.test(cleanWord || rawFront),
  };
}

function normalizeJapaneseInput(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    )
    .replace(/[\s・,、。~～\-_/／]+/g, ' ')
    .trim()
    .toLowerCase();
}

function normalizeMeaningToken(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?。]+$/g, '')
    .trim();
}

/**
 * Returns the canonical target answer and acceptable variants for a given fill column.
 */
export function getFillTarget(card, columnKey) {
  const fields = extractCardFields(card);

  if (columnKey === 'word') {
    const expected = fields.cleanWord || fields.rawFront;
    if (!expected) return { hasTarget: false, expected: '', variants: [] };
    const strippedGrammar = expected
      .replace(/^[~～…]+/, '')
      .replace(/\s*\(\d+\)\s*$/, '')
      .trim();
    const variants = [fields.cleanWord, fields.rawFront, strippedGrammar]
      .filter(Boolean)
      .map((v) => v.normalize('NFKC').replace(/\s+/g, '').toLowerCase());
    return {
      hasTarget: true,
      expected,
      variants: Array.from(new Set(variants)),
      mode: 'jp',
    };
  }

  if (columnKey === 'reading') {
    // Pure kana words (no Kanji) can still be checked if no explicit reading
    const expected =
      fields.reading || (!fields.hasKanji ? fields.cleanWord : '');
    if (!expected) return { hasTarget: false, expected: '', variants: [] };
    const rawParts = expected
      .split(/[・,、/;；|]+/)
      .map((p) => p.replace(/\([^)]*\)|（[^）]*）/g, '').trim())
      .filter(Boolean);
    const variants = [expected, ...rawParts]
      .map((v) => normalizeJapaneseInput(v).replace(/\s+/g, ''))
      .filter(Boolean);
    return {
      hasTarget: true,
      expected,
      variants: Array.from(new Set(variants)),
      mode: 'kana',
    };
  }

  if (columnKey === 'meaning') {
    const expected = fields.meaning;
    if (!expected) return { hasTarget: false, expected: '', variants: [] };
    const withoutParens = expected.replace(/\([^)]*\)|（[^）]*）/g, '').trim();
    const segments = withoutParens
      .split(/[,;/•|]+/)
      .map((s) => normalizeMeaningToken(s))
      .filter((s) => s.length >= 1);
    const variants = [
      normalizeMeaningToken(expected),
      normalizeMeaningToken(withoutParens),
      ...segments,
    ].filter(Boolean);
    return {
      hasTarget: true,
      expected,
      variants: Array.from(new Set(variants)),
      mode: 'text',
    };
  }

  if (columnKey === 'hanVietOrConj') {
    const expected = fields.hanVietOrConj;
    if (!expected) return { hasTarget: false, expected: '', variants: [] };
    const parts = expected
      .split(/[,;/•|\n]+/)
      .map((s) => normalizeMeaningToken(s))
      .filter(Boolean);
    const variants = [normalizeMeaningToken(expected), ...parts].filter(Boolean);
    return {
      hasTarget: true,
      expected,
      variants: Array.from(new Set(variants)),
      mode: 'text',
    };
  }

  return { hasTarget: false, expected: '', variants: [] };
}

/**
 * Evaluates a user's fill-in answer for a specific card and column.
 */
export function checkFillAnswer(card, columnKey, userInput) {
  const target = getFillTarget(card, columnKey);
  if (!target.hasTarget) {
    return { hasTarget: false, expected: '', isCorrect: null };
  }

  const trimmed = String(userInput || '').trim();
  if (!trimmed) {
    return { hasTarget: true, expected: target.expected, isCorrect: false };
  }

  if (target.mode === 'jp') {
    const norm = trimmed.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
    return {
      hasTarget: true,
      expected: target.expected,
      isCorrect: target.variants.includes(norm),
    };
  }

  if (target.mode === 'kana') {
    const norm = normalizeJapaneseInput(trimmed).replace(/\s+/g, '');
    return {
      hasTarget: true,
      expected: target.expected,
      isCorrect: target.variants.includes(norm),
    };
  }

  const normText = normalizeMeaningToken(trimmed);
  return {
    hasTarget: true,
    expected: target.expected,
    isCorrect: target.variants.includes(normText),
  };
}

const CARD_STATUS_THEMES = {
  due: {
    border: 'border-amber-200 hover:border-amber-300',
    headerBg: 'bg-amber-50/90',
    headerBorder: 'border-amber-200/80',
    stackClass: 'border-amber-200 bg-amber-50/50',
  },
  again: {
    border: 'border-rose-200 hover:border-rose-300',
    headerBg: 'bg-rose-50/85',
    headerBorder: 'border-rose-200/80',
    stackClass: 'border-rose-200 bg-rose-50/40',
  },
  learned: {
    border: 'border-sky-200 hover:border-sky-300',
    headerBg: 'bg-sky-50/85',
    headerBorder: 'border-sky-200/80',
    stackClass: 'border-sky-200 bg-sky-50/40',
  },
  remembered: {
    border: 'border-sky-300 hover:border-sky-400',
    headerBg: 'bg-sky-100/75',
    headerBorder: 'border-sky-200',
    stackClass: 'border-sky-300 bg-sky-100/40',
  },
  mastered: {
    border: 'border-emerald-200 hover:border-emerald-300',
    headerBg: 'bg-emerald-50/85',
    headerBorder: 'border-emerald-200/80',
    stackClass: 'border-emerald-200 bg-emerald-50/40',
  },
  unseen: {
    border: 'border-slate-200 hover:border-slate-300',
    headerBg: 'bg-slate-50/90',
    headerBorder: 'border-slate-200',
    stackClass: 'border-slate-200 bg-slate-50/70',
  },
};

export function getCardStatusTheme(displayStatus, isDue = false) {
  if (isDue) return CARD_STATUS_THEMES.due;
  return CARD_STATUS_THEMES[displayStatus] || CARD_STATUS_THEMES.unseen;
}

export const BULK_DELIMITERS = {
  pipe: '|',
  tab: '\t',
  comma: ',',
};

function splitBulkLine(line, delimiterKey) {
  const sep = BULK_DELIMITERS[delimiterKey] || '|';
  if (sep !== ',') {
    return line.split(sep).map((cell) => cell.trim());
  }
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseBulkCardsText(rawText, delimiterKey = 'pipe') {
  if (!rawText || typeof rawText !== 'string') {
    return { rows: [], validRows: [], invalidCount: 0 };
  }

  const lines = rawText.split(/\r?\n/);
  const rows = [];
  const validRows = [];
  let invalidCount = 0;

  lines.forEach((rawLine, idx) => {
    if (!rawLine.trim()) return;
    const cells = splitBulkLine(rawLine, delimiterKey);
    const rawFront = cells[0] || '';
    let reading = '';
    let meaning = '';
    let usageNotes = '';

    if (cells.length >= 4) {
      reading = cells[1] || '';
      meaning = cells[2] || '';
      usageNotes = cells.slice(3).join(' ').trim();
    } else if (cells.length === 3) {
      reading = cells[1] || '';
      meaning = cells[2] || '';
    } else if (cells.length === 2) {
      meaning = cells[1] || '';
    }

    const split = splitInlineReading(rawFront);
    const frontText =
      split.reading && split.cleanWord ? split.cleanWord : rawFront.trim();
    if (!reading && split.reading) {
      reading = split.reading;
    }

    const isValid = Boolean(frontText && meaning);
    const row = {
      lineNumber: idx + 1,
      frontText,
      reading,
      meaning,
      usageNotes,
      isValid,
    };
    rows.push(row);
    if (isValid) {
      validRows.push(row);
    } else {
      invalidCount += 1;
    }
  });

  return { rows, validRows, invalidCount };
}
