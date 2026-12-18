import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Navigate,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  PlusIcon,
  PencilSquareIcon,
  TrashIcon,
  BookOpenIcon,
  ArrowRightIcon,
  PlayIcon,
  CheckIcon,
  LightBulbIcon,
  Square3Stack3DIcon,
  TrophyIcon,
  XMarkIcon,
  EllipsisHorizontalIcon,
} from '@heroicons/react/24/outline';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Dropdown from '../components/ui/Dropdown';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import { CourseProgressRingSvg } from '../components/ui/SvgIcons';
import heroFujiSakuraImg from '../assets/courses/hero-fuji-sakura.jpg';
import vocabHeaderBgImg from '../assets/courses/vocab-header-bg.jpg';
import kanjiHeaderBgImg from '../assets/courses/kanji-header-bg.jpg';
import grammarHeaderBgImg from '../assets/courses/grammar-header-bg.jpg';
import mascotManekiNekoImg from '../assets/courses/mascot-maneki-neko.png';
import { useAuth } from '../context/useAuth';
import { useSystemConfig } from '../context/useSystemConfig';
import { useToast } from '../context/useToast';
import {
  getCardTypeOptions,
  JLPT_LEVELS,
} from '../constants/cards';
import {
  fetchCourses,
  fetchCards,
  createCourse,
  updateCourse,
  deleteCourse,
  syncCardReviews,
} from '../services/api';
import {
  getCardStatusMap,
  mergeServerSrsMap,
  getLastStudySession,
  saveLastStudySession,
  getUnsyncedSyncPayload,
  clearSyncedReviews,
} from '../services/studyProgress';

const ROADMAP_STAGES = ['starter', 'N5', 'N4', 'N3', 'N2', 'N1'];
const TYPE_GROUP_ORDER = ['vocabulary', 'kanji', 'grammar'];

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

const SUBJECT_THEME = {
  vocabulary: {
    kana: 'あ',
    headerBg: 'bg-[var(--color-brand-blue-soft)]',
    headerBgImg: vocabHeaderBgImg,
    kanaBg: 'bg-[var(--color-brand-blue-tile)]',
    cardBorder: 'border-[var(--color-brand-blue-border)]',
    ink: 'text-[var(--color-brand-blue-ink)]',
  },
  kanji: {
    kana: '漢',
    headerBg: 'bg-[var(--color-brand-yellow-soft)]',
    headerBgImg: kanjiHeaderBgImg,
    kanaBg: 'bg-[var(--color-brand-yellow-tile)]',
    cardBorder: 'border-[var(--color-brand-yellow-border)]',
    ink: 'text-[var(--color-brand-yellow-ink)]',
  },
  grammar: {
    kana: '文',
    headerBg: 'bg-[var(--color-brand-orange-soft)]',
    headerBgImg: grammarHeaderBgImg,
    kanaBg: 'bg-[var(--color-brand-orange-tile)]',
    cardBorder: 'border-[var(--color-brand-orange-border)]',
    ink: 'text-[var(--color-brand-orange-ink)]',
  },
};

const STARTER_COLUMN_STYLES = ['vocabulary', 'kanji', 'grammar'];

export default function CoursesPage() {
  const outletContext = useOutletContext() || {};
  const { openSidebar } = outletContext;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const hasLegacyStudyParams = Boolean(
    searchParams.get('course') || searchParams.get('status')
  );
  const {
    user,
    isGuest,
    loading: authLoading,
    hasPermission,
    hasAnyPermission,
  } = useAuth();
  const { isModuleEnabled, getModuleBlockReason, getModuleInfo } =
    useSystemConfig();
  const { showToast } = useToast();
  const { t, i18n } = useTranslation(['study', 'common']);

  useEffect(() => {
    document.title = t('study:pageTitles.courses');
  }, [t]);

  const coursesModuleEnabled = isModuleEnabled('courses');
  const canViewCourses = Boolean(
    coursesModuleEnabled &&
      (isGuest ||
        hasAnyPermission([
          'courses.view',
          'courses.view_all',
          'courses.edit',
          'courses.delete',
        ]))
  );
  const cardsModuleEnabled = isModuleEnabled('study.cards');
  const canViewCards = Boolean(
    cardsModuleEnabled &&
      (isGuest ||
        hasAnyPermission([
          'cards.view',
          'cards.view_all',
          'cards.edit',
          'cards.delete',
        ]))
  );
  const canCreateCourse = Boolean(
    !isGuest &&
      user &&
      (hasPermission('courses.create') || hasPermission('courses.create_own'))
  );

  const [courses, setCourses] = useState([]);
  const [cards, setCards] = useState([]);
  const [statusByScope, setStatusByScope] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedStage, setSelectedStage] = useState(null);

  // Course form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [contentLang, setContentLang] = useState('vi');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [enTitle, setEnTitle] = useState('');
  const [enDescription, setEnDescription] = useState('');
  const [level, setLevel] = useState('N3');
  const [cardType, setCardType] = useState('grammar');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const userStorageKey = user?.id ? `user_${user.id}` : 'guest';
  const statusMap = useMemo(
    () => statusByScope[userStorageKey] ?? getCardStatusMap(user),
    [statusByScope, userStorageKey, user]
  );
  const lastSession = useMemo(() => getLastStudySession(user), [user]);

  const reloadCourses = useCallback(async () => {
    if (authLoading || !canViewCourses) return;
    setLoading(true);
    setError(null);
    try {
      const [coursesData, cardsData] = await Promise.all([
        fetchCourses(),
        canViewCards ? fetchCards().catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),
      ]);
      setCourses(Array.isArray(coursesData) ? coursesData : []);
      const loadedCards = Array.isArray(cardsData?.results)
        ? cardsData.results
        : Array.isArray(cardsData?.cards)
          ? cardsData.cards
          : [];
      setCards(loadedCards);
      if (
        cardsData?.srs_states &&
        typeof cardsData.srs_states === 'object'
      ) {
        const merged = mergeServerSrsMap(user, cardsData.srs_states);
        setStatusByScope((prev) => ({
          ...prev,
          [userStorageKey]: merged.statusMap,
        }));
      }
      if (!isGuest && user?.id) {
        const unsyncedPayload = getUnsyncedSyncPayload(user);
        if (Object.keys(unsyncedPayload).length > 0) {
          syncCardReviews(unsyncedPayload)
            .then((res) => {
              clearSyncedReviews(user, unsyncedPayload);
              if (res?.srs_states) {
                const synced = mergeServerSrsMap(user, res.srs_states);
                setStatusByScope((prev) => ({
                  ...prev,
                  [userStorageKey]: synced.statusMap,
                }));
              }
            })
            .catch(() => {});
        }
      }
    } catch {
      setError(t('study:courses.loadError'));
    } finally {
      setLoading(false);
    }
  }, [authLoading, canViewCards, canViewCourses, isGuest, t, user, userStorageKey]);

  useEffect(() => {
    if (authLoading || hasLegacyStudyParams || !canViewCourses) return;
    let ignore = false;
    Promise.all([
      fetchCourses(),
      canViewCards ? fetchCards().catch(() => ({ results: [] })) : Promise.resolve({ results: [] }),
    ])
      .then(([coursesData, cardsData]) => {
        if (!ignore) {
          setCourses(Array.isArray(coursesData) ? coursesData : []);
          const loadedCards = Array.isArray(cardsData?.results)
            ? cardsData.results
            : Array.isArray(cardsData?.cards)
              ? cardsData.cards
              : [];
          setCards(loadedCards);
          if (
            cardsData?.srs_states &&
            typeof cardsData.srs_states === 'object'
          ) {
            const merged = mergeServerSrsMap(user, cardsData.srs_states);
            setStatusByScope((prev) => ({
              ...prev,
              [userStorageKey]: merged.statusMap,
            }));
          }
          if (!isGuest && user?.id) {
            const unsyncedPayload = getUnsyncedSyncPayload(user);
            if (Object.keys(unsyncedPayload).length > 0) {
              syncCardReviews(unsyncedPayload)
                .then((res) => {
                  clearSyncedReviews(user, unsyncedPayload);
                  if (!ignore && res?.srs_states) {
                    const synced = mergeServerSrsMap(user, res.srs_states);
                    setStatusByScope((prev) => ({
                      ...prev,
                      [userStorageKey]: synced.statusMap,
                    }));
                  }
                })
                .catch(() => {});
            }
          }
          setError(null);
        }
      })
      .catch(() => {
        if (!ignore) {
          setError(t('study:courses.loadError'));
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [
    authLoading,
    canViewCards,
    canViewCourses,
    hasLegacyStudyParams,
    isGuest,
    user,
    userStorageKey,
    i18n.language,
    t,
  ]);

  useEffect(() => {
    if (!isFormOpen) return undefined;
    const handleKeyDown = (e) => {
      if (
        e.defaultPrevented ||
        document.querySelector('[data-dropdown-open="true"]')
      ) {
        return;
      }
      if (e.key === 'Escape' && !submitting) {
        setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormOpen, submitting]);

  // Compute per-course studied card counts and overall stats
  const courseProgressMap = useMemo(() => {
    const map = {};
    for (const course of courses) {
      map[String(course.id)] = {
        total: course.card_count ?? 0,
        studied: 0,
      };
    }

    for (const card of cards) {
      const cid = card.course ? String(card.course) : '';
      if (!cid) continue;
      if (!map[cid]) {
        map[cid] = { total: 0, studied: 0 };
      }
      const st = statusMap[String(card.id)];
      if (st === 'learned' || st === 'remembered' || st === 'mastered') {
        map[cid].studied += 1;
      }
    }

    return map;
  }, [courses, cards, statusMap]);

  // Compute per-stage totals (all courses regardless of type/progress filter)
  const stageStatsMap = useMemo(() => {
    const map = {};
    for (const stageId of ROADMAP_STAGES) {
      map[stageId] = { courseCount: 0, totalCards: 0, studiedCards: 0 };
    }
    for (const c of courses) {
      const lvl = c.level && map[c.level] ? c.level : 'N3';
      const prog = courseProgressMap[String(c.id)] || {
        total: c.card_count ?? 0,
        studied: 0,
      };
      map[lvl].courseCount += 1;
      map[lvl].totalCards += prog.total;
      map[lvl].studiedCards += prog.studied;
    }
    return map;
  }, [courses, courseProgressMap]);

  // Determine the most recently accessed course for "TIẾP TỤC HỌC"
  const recentCourse = useMemo(() => {
    if (courses.length === 0) return null;

    if (lastSession?.courseId) {
      const matched = courses.find(
        (c) => String(c.id) === String(lastSession.courseId)
      );
      if (matched) return matched;
    }

    if (lastSession?.cardId && cards.length > 0) {
      const lastCard = cards.find(
        (c) => String(c.id) === String(lastSession.cardId)
      );
      if (lastCard?.course) {
        const matched = courses.find(
          (c) => String(c.id) === String(lastCard.course)
        );
        if (matched) return matched;
      }
    }

    const inProgressCourse = courses.find((c) => {
      const prog = courseProgressMap[String(c.id)];
      return prog && prog.studied > 0;
    });

    return inProgressCourse || courses[0];
  }, [courses, cards, lastSession, courseProgressMap]);

  const currentLevel = useMemo(() => {
    if (recentCourse?.level && ROADMAP_STAGES.includes(recentCourse.level)) {
      return recentCourse.level;
    }
    const firstWithCourses = ROADMAP_STAGES.find(
      (st) => (stageStatsMap[st]?.courseCount || 0) > 0
    );
    return firstWithCourses || 'N3';
  }, [recentCourse, stageStatsMap]);

  const viewedStage = selectedStage || currentLevel;

  const handleSelectCourseToStudy = (course) => {
    if (!course?.id) return;
    saveLastStudySession(user, { courseId: course.id });
    navigate(`/study?course=${course.id}`);
  };

  const handleOpenCreate = (presetLevel = 'N3', presetType = 'grammar') => {
    setEditingCourse(null);
    setContentLang('vi');
    setTitle('');
    setDescription('');
    setEnTitle('');
    setEnDescription('');
    setLevel(JLPT_LEVELS.includes(presetLevel) ? presetLevel : 'N3');
    setCardType(TYPE_GROUP_ORDER.includes(presetType) ? presetType : 'grammar');
    setIsPublic(true);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleOpenEdit = (course) => {
    setEditingCourse(course);
    setContentLang('vi');
    setTitle(course.source_values?.title ?? course.title ?? '');
    setDescription(
      course.source_values?.description ?? course.description ?? ''
    );
    setEnTitle(course.translations?.en?.title || '');
    setEnDescription(course.translations?.en?.description || '');
    setLevel(course.level || 'N3');
    setCardType(course.card_type || 'grammar');
    setIsPublic(course.is_public ?? true);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSubmitCourse = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setContentLang('vi');
      setFormError(t('study:courses.titleRequiredError'));
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      const existingTranslations =
        editingCourse?.translations &&
        typeof editingCourse.translations === 'object'
          ? editingCourse.translations
          : {};
      const enFields = {
        title: enTitle.trim(),
        description: enDescription.trim(),
      };
      const hasEnContent = Object.values(enFields).some(Boolean);
      const nextTranslations = { ...existingTranslations };
      if (hasEnContent) {
        nextTranslations.en = enFields;
      } else {
        delete nextTranslations.en;
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        translations: nextTranslations,
        level,
        card_type: cardType,
        is_public: Boolean(isPublic),
      };
      if (editingCourse?.id) {
        await updateCourse(editingCourse.id, payload);
        showToast(t('study:courses.updateSuccess'), 'success');
      } else {
        await createCourse(payload);
        showToast(t('study:courses.createSuccess'), 'success');
      }
      setIsFormOpen(false);
      await reloadCourses();
    } catch (err) {
      setFormError(err.message || t('study:courses.saveError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCourse = async (course) => {
    const confirmed = window.confirm(
      t('study:courses.deleteConfirm', { title: course.title })
    );
    if (!confirmed) return;

    try {
      await deleteCourse(course.id);
      showToast(
        t('study:courses.deleteSuccess', { title: course.title }),
        'info'
      );
      await reloadCourses();
    } catch (err) {
      showToast(err.message || t('study:courses.deleteError'), 'error');
    }
  };

  if (hasLegacyStudyParams) {
    return <Navigate to={`/study?${searchParams.toString()}`} replace />;
  }

  if (!canViewCourses) {
    const isRoleRestricted =
      !coursesModuleEnabled
        ? getModuleBlockReason('courses') === 'role_restricted'
        : true;
    const note = getModuleInfo('courses')?.maintenance_note;
    return (
      <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex flex-col gap-3.5 sm:gap-4">
        {openSidebar && (
          <div className="flex lg:hidden items-center justify-end">
            <button
              type="button"
              onClick={openSidebar}
              aria-label={t('common:nav.openMenu')}
              className="w-9 h-9 rounded-control border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer transition-colors duration-150"
            >
              <EllipsisHorizontalIcon className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        )}
        <EmptyState
          title={
            isRoleRestricted
              ? t('study:courses.blockedTitle')
              : t('study:courses.disabledTitle')
          }
          description={
            isRoleRestricted
              ? t('study:courses.blockedDesc')
              : note || t('study:courses.disabledDescFallback')
          }
        />
      </main>
    );
  }

  return (
    <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex flex-col gap-3.5 sm:gap-4">
      {/* Create / Edit Course Modal */}
      {!isGuest && isFormOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4 animate-backdrop-in"
          onClick={() => {
            if (!submitting) setIsFormOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-modal-title"
        >
          <div
            className="bg-white border border-slate-200 rounded-surface shadow-sm max-w-lg w-full max-h-[90vh] flex flex-col animate-popup-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200 rounded-t-surface flex items-center justify-between">
              <h2
                id="course-modal-title"
                className="text-sm sm:text-base font-semibold text-slate-900"
              >
                {editingCourse
                  ? t('study:courses.editModalTitle')
                  : t('study:courses.createModalTitle')}
              </h2>
              <Button
                variant="secondary"
                size="icon"
                disabled={submitting}
                onClick={() => {
                  if (!submitting) setIsFormOpen(false);
                }}
                aria-label={t('study:courses.closeFormAria')}
              >
                <XMarkIcon className="w-5 h-5" aria-hidden="true" />
              </Button>
            </div>

            <form
              noValidate
              onSubmit={handleSubmitCourse}
              className="p-4 sm:p-6 overflow-y-auto flex flex-col gap-4"
            >
              {formError && (
                <div
                  className="bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm rounded-control p-3"
                  role="alert"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="course-type-select"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    {t('study:courses.typeLabel')}
                  </label>
                  <Dropdown
                    id="course-type-select"
                    value={cardType}
                    onChange={setCardType}
                    options={getCardTypeOptions()}
                  />
                </div>

                <div>
                  <label
                    htmlFor="course-level-select"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    {t('study:courses.levelLabel')}
                  </label>
                  <Dropdown
                    id="course-level-select"
                    value={level}
                    onChange={setLevel}
                    options={JLPT_LEVELS}
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex flex-col gap-3.5">
                <div
                  role="tablist"
                  aria-label={t('common:contentForm.languageTabsAria')}
                  className="inline-flex bg-slate-100 border border-slate-200 p-1 rounded-control gap-1 self-start"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={contentLang === 'vi'}
                    onClick={() => setContentLang('vi')}
                    className={`px-3 py-1 text-xs font-medium rounded-control transition-colors duration-150 cursor-pointer ${
                      contentLang === 'vi'
                        ? 'bg-sky-700 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {t('common:contentForm.viTab')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={contentLang === 'en'}
                    onClick={() => setContentLang('en')}
                    className={`px-3 py-1 text-xs font-medium rounded-control transition-colors duration-150 cursor-pointer ${
                      contentLang === 'en'
                        ? 'bg-sky-700 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {t('common:contentForm.enTab')}
                  </button>
                </div>

                {contentLang === 'vi' ? (
                  <>
                    <div>
                      <label
                        htmlFor="course-title-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        {t('study:courses.titleLabel')}
                      </label>
                      <input
                        id="course-title-input"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full min-h-10 px-3.5 py-2 rounded-control border border-slate-200 bg-white hover:border-slate-300 text-slate-900 text-sm transition-colors duration-150 focus:border-sky-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="course-desc-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        {t('study:courses.descriptionLabel')}
                      </label>
                      <textarea
                        id="course-desc-input"
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-control border border-slate-200 bg-white hover:border-slate-300 text-slate-900 text-sm transition-colors duration-150 focus:border-sky-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 resize-y"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="course-title-en-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        {t('study:courses.titleEnLabel')}
                      </label>
                      <input
                        id="course-title-en-input"
                        type="text"
                        value={enTitle}
                        onChange={(e) => setEnTitle(e.target.value)}
                        className="w-full min-h-10 px-3.5 py-2 rounded-control border border-slate-200 bg-white hover:border-slate-300 text-slate-900 text-sm transition-colors duration-150 focus:border-sky-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="course-desc-en-input"
                        className="block text-xs font-medium text-slate-700 mb-1.5"
                      >
                        {t('study:courses.descriptionEnLabel')}
                      </label>
                      <textarea
                        id="course-desc-en-input"
                        rows={2}
                        value={enDescription}
                        onChange={(e) => setEnDescription(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-control border border-slate-200 bg-white hover:border-slate-300 text-slate-900 text-sm transition-colors duration-150 focus:border-sky-700 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 resize-y"
                      />
                    </div>
                  </>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t('study:courses.visibilityLabel')}
                </span>
                <div className="flex bg-slate-100 border border-slate-200 rounded-control p-1 gap-1">
                  <button
                    type="button"
                    aria-pressed={Boolean(isPublic)}
                    onClick={() => setIsPublic(true)}
                    className={`flex-1 min-h-9 text-xs sm:text-sm font-medium rounded-control cursor-pointer transition-colors duration-150 ${
                      isPublic
                        ? 'bg-sky-700 text-white'
                        : 'bg-transparent text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {t('study:courses.publicOption')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isPublic}
                    onClick={() => setIsPublic(false)}
                    className={`flex-1 min-h-9 text-xs sm:text-sm font-medium rounded-control cursor-pointer transition-colors duration-150 ${
                      !isPublic
                        ? 'bg-sky-700 text-white'
                        : 'bg-transparent text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {t('study:courses.privateOption')}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <Button
                  variant="secondary"
                  disabled={submitting}
                  onClick={() => {
                    if (!submitting) setIsFormOpen(false);
                  }}
                >
                  {t('common:actions.cancel')}
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting
                    ? t('common:actions.saving')
                    : t('study:courses.saveCourseButton')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {openSidebar && (error || (!loading && courses.length === 0)) && (
        <div className="flex lg:hidden items-center justify-end">
          <button
            type="button"
            onClick={openSidebar}
            aria-label={t('common:nav.openMenu')}
            className="w-9 h-9 rounded-control border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer transition-colors duration-150"
          >
            <EllipsisHorizontalIcon className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {error ? (
        <EmptyState
          title={t('study:courses.loadErrorTitle')}
          description={error}
          actionLabel={t('common:actions.retry')}
          onAction={reloadCourses}
        />
      ) : loading && courses.length === 0 ? (
        <Skeleton variant="courses" />
      ) : courses.length === 0 ? (
        <EmptyState
          title={t('study:courses.emptyTitle')}
          description={t('study:courses.emptyDesc')}
          actionLabel={
            canCreateCourse ? t('study:courses.createButton') : undefined
          }
          onAction={canCreateCourse ? handleOpenCreate : undefined}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {/* 1. Page Header Bar */}
          <div className="flex items-start sm:items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {t('study:courses.roadmap.pageTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {t('study:courses.roadmap.pageSubtitle')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canViewCards && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/study')}
                >
                  {t('study:courses.studyAllCards')}
                </Button>
              )}

              {canCreateCourse && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    handleOpenCreate(
                      viewedStage === 'starter' ? 'N5' : viewedStage,
                      'grammar'
                    )
                  }
                >
                  <PlusIcon className="w-4 h-4" aria-hidden="true" />
                  <span>{t('study:courses.createButton')}</span>
                </Button>
              )}

              {openSidebar && (
                <button
                  type="button"
                  onClick={openSidebar}
                  aria-label={t('common:nav.openMenu')}
                  className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 rounded-control border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer transition-colors duration-150"
                >
                  <EllipsisHorizontalIcon className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Unified Editorial Learning Curriculum Workspace */}
          {(() => {
            const stageStats = stageStatsMap[viewedStage] || {
              courseCount: 0,
              totalCards: 0,
              studiedCards: 0,
            };
            const stagePct =
              stageStats.totalCards > 0
                ? Math.min(
                    100,
                    Math.round(
                      (stageStats.studiedCards / stageStats.totalCards) * 100
                    )
                  )
                : 0;
            const stageCourses = courses.filter(
              (c) => (c.level || 'N3') === viewedStage
            );
            const stageResumeCourse =
              viewedStage === 'starter'
                ? null
                : recentCourse && (recentCourse.level || 'N3') === viewedStage
                  ? recentCourse
                  : stageCourses.find(
                      (c) => (courseProgressMap[String(c.id)]?.studied || 0) > 0
                    ) || stageCourses[0] || null;
            const currentStageIdx = ROADMAP_STAGES.indexOf(currentLevel);
            const stageBadgeLabel =
              viewedStage === 'starter'
                ? t('study:courses.roadmap.starterTitle')
                : t(`study:courses.roadmap.levels.${viewedStage}.label`);
            const stageShortCode =
              viewedStage === 'starter'
                ? t('study:courses.roadmap.starterShort')
                : viewedStage;
            const starterColumnsRaw = t(
              'study:courses.roadmap.starterColumns',
              { returnObjects: true }
            );
            const starterColumns = Array.isArray(starterColumnsRaw)
              ? starterColumnsRaw
              : [];

            return (
              <div className="flex flex-col gap-5">
                {/* 2. Illustrated Hero Banner (Mt. Fuji + Pagoda + Sakura) */}
                <section
                  aria-label={stageBadgeLabel}
                  className="relative overflow-hidden rounded-surface bg-[var(--color-hero-cream)] px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-4 md:min-h-[296px] xl:min-h-[320px] flex flex-col justify-between"
                >
                  <img
                    src={heroFujiSakuraImg}
                    alt=""
                    aria-hidden="true"
                    className="hidden md:block absolute inset-y-0 right-0 w-[88%] lg:w-[85%] xl:w-[82%] h-full object-cover object-[right_38%] pointer-events-none select-none [mask-image:linear-gradient(to_right,transparent_0%,transparent_8%,black_28%)]"
                  />

                  <div className="relative z-10 flex flex-col justify-between flex-1 gap-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="h-7 px-3 rounded-full bg-[var(--color-hero-cream-pill)] text-[var(--color-hero-cream-ink)] text-xs font-semibold inline-flex items-center">
                        {viewedStage === currentLevel
                          ? t('study:courses.roadmap.currentLevelLabel')
                          : t('study:courses.roadmap.selectedLevelLabel')}
                      </span>

                      <span className="h-7 px-3 rounded-full bg-white/95 text-sky-700 text-xs font-semibold inline-flex items-center">
                        {stageBadgeLabel}
                      </span>
                    </div>

                    <div className="max-w-lg flex flex-col gap-1">
                      <p className="font-jp text-2xl sm:text-[32px] font-bold text-slate-900 leading-tight tracking-tight">
                        {t('study:courses.roadmap.heroGreetingJp')}
                      </p>
                      <h2 className="text-xl sm:text-[26px] font-bold text-slate-900 leading-tight tracking-tight">
                        {t('study:courses.roadmap.heroMotivation')}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
                        {t('study:courses.roadmap.heroLearningAt', {
                          level: stageShortCode,
                        })}
                      </p>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {stageResumeCourse ? (
                          <Button
                            variant="primary"
                            size="md"
                            onClick={() =>
                              handleSelectCourseToStudy(stageResumeCourse)
                            }
                            className="rounded-full px-5"
                          >
                            <PlayIcon className="w-4 h-4" aria-hidden="true" />
                            <span>
                              {t('study:courses.roadmap.continueLearningBtn')}
                            </span>
                            <ArrowRightIcon
                              className="w-4 h-4"
                              aria-hidden="true"
                            />
                          </Button>
                        ) : (
                          <Button
                            variant="primary"
                            size="md"
                            onClick={() => navigate('/study')}
                            className="rounded-full px-5"
                          >
                            <PlayIcon className="w-4 h-4" aria-hidden="true" />
                            <span>{t('study:courses.studyAllCards')}</span>
                            <ArrowRightIcon
                              className="w-4 h-4"
                              aria-hidden="true"
                            />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3 sm:gap-0 self-start lg:self-auto">
                        <div className="flex items-center gap-2.5 min-w-0 sm:pr-6">
                          <span className="w-9 h-9 rounded-full bg-white/95 text-sky-700 inline-flex items-center justify-center shrink-0">
                            <BookOpenIcon
                              className="w-5 h-5"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                              {stageStats.courseCount}
                            </span>
                            <span className="text-[11px] sm:text-xs text-slate-700 truncate">
                              {t('study:courses.roadmap.availableDecks')}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 min-w-0 sm:px-6 sm:border-l sm:border-[#ead8b8]">
                          <span className="w-9 h-9 rounded-full bg-white/95 text-sky-700 inline-flex items-center justify-center shrink-0">
                            <Square3Stack3DIcon
                              className="w-5 h-5"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                              {stageStats.totalCards}
                            </span>
                            <span className="text-[11px] sm:text-xs text-slate-700 truncate">
                              {t('study:courses.roadmap.totalCards')}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 min-w-0 sm:pl-6 sm:border-l sm:border-[#ead8b8]">
                          <CourseProgressRingSvg
                            percentage={stagePct}
                            className="w-9 h-9 shrink-0"
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="text-base sm:text-lg font-bold text-slate-900 tabular-nums leading-tight">
                              {stagePct}%
                            </span>
                            <span className="text-[11px] sm:text-xs text-slate-700 truncate">
                              {t('study:courses.roadmap.completed')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3. Horizontal Milestone Journey (Starter -> N5 -> N4 -> N3 -> N2 -> N1) */}
                <section className="flex flex-col gap-3.5">
                  <div className="flex items-start sm:items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {t('study:courses.roadmap.journeyTitle')}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {t('study:courses.roadmap.journeySubtitle')}
                      </p>
                    </div>

                    {viewedStage !== currentLevel && (
                      <button
                        type="button"
                        onClick={() => setSelectedStage(currentLevel)}
                        className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
                      >
                        <span>{t('study:courses.roadmap.viewRoadmap')}</span>
                        <ArrowRightIcon
                          className="w-4 h-4"
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  </div>

                  {/* Desktop Horizontal Connected Stepper */}
                  <div
                    className="hidden sm:grid grid-cols-6 relative pt-1"
                    role="tablist"
                    aria-label={t('study:courses.roadmap.journeyTitle')}
                  >
                    <div
                      className="absolute top-[25px] left-[8.3%] right-[8.3%] h-0.5 bg-slate-200 pointer-events-none"
                      aria-hidden="true"
                    >
                      {currentStageIdx > 0 && (
                        <div
                          className="h-full bg-emerald-500 transition-all duration-200"
                          style={{
                            width: `${(currentStageIdx / (ROADMAP_STAGES.length - 1)) * 100}%`,
                          }}
                        />
                      )}
                    </div>

                    {ROADMAP_STAGES.map((stageId, idx) => {
                      const isViewed = viewedStage === stageId;
                      const isCurrent = currentLevel === stageId;
                      const isDone =
                        currentStageIdx >= 0 && idx < currentStageIdx;
                      const stageLabel =
                        stageId === 'starter'
                          ? t('study:courses.roadmap.starterShort')
                          : stageId;
                      const subLabel = isCurrent
                        ? t('study:courses.roadmap.currentBadge')
                        : t(`study:courses.roadmap.stageShort.${stageId}`);
                      const upcomingNumber = stageId.startsWith('N')
                        ? stageId.slice(1)
                        : idx + 1;

                      return (
                        <button
                          key={stageId}
                          type="button"
                          role="tab"
                          aria-selected={isViewed}
                          onClick={() => setSelectedStage(stageId)}
                          className="group flex flex-col items-center text-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 rounded-control py-1"
                        >
                          <span
                            className={`relative z-10 rounded-full inline-flex items-center justify-center transition-colors duration-150 ${
                              isViewed
                                ? 'w-11 h-11 bg-primary text-primary-contrast border-[3px] border-white ring-4 ring-[var(--color-primary-border)]'
                                : isDone
                                  ? 'w-9 h-9 my-1 bg-emerald-600 text-white border-2 border-white group-hover:bg-emerald-700'
                                  : 'w-9 h-9 my-1 bg-slate-200 text-slate-600 border-2 border-white group-hover:bg-slate-300'
                            }`}
                          >
                            {isViewed ? (
                              <BookOpenIcon
                                className="w-5 h-5"
                                aria-hidden="true"
                              />
                            ) : isDone ? (
                              <CheckIcon
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            ) : stageId === 'N1' ? (
                              <TrophyIcon
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <span className="text-xs font-bold tabular-nums">
                                {upcomingNumber}
                              </span>
                            )}
                          </span>

                          <div className="flex flex-col items-center gap-0.5">
                            <span
                              className={`text-xs sm:text-sm ${
                                isViewed
                                  ? 'font-bold text-slate-900'
                                  : 'font-semibold text-slate-800'
                              }`}
                            >
                              {stageLabel}
                            </span>
                            <span
                              className={`text-[11px] ${
                                isViewed
                                  ? 'font-semibold text-sky-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {subLabel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Mobile 3x2 Stepper Grid */}
                  <div
                    className="grid grid-cols-3 gap-2 sm:hidden"
                    role="tablist"
                    aria-label={t('study:courses.roadmap.journeyTitle')}
                  >
                    {ROADMAP_STAGES.map((stageId, idx) => {
                      const isViewed = viewedStage === stageId;
                      const isCurrent = currentLevel === stageId;
                      const isDone =
                        currentStageIdx >= 0 && idx < currentStageIdx;
                      const stageLabel =
                        stageId === 'starter'
                          ? t('study:courses.roadmap.starterShort')
                          : stageId;
                      const subLabel = isCurrent
                        ? t('study:courses.roadmap.currentBadge')
                        : t(`study:courses.roadmap.stageShort.${stageId}`);

                      return (
                        <button
                          key={stageId}
                          type="button"
                          role="tab"
                          aria-selected={isViewed}
                          onClick={() => setSelectedStage(stageId)}
                          className={`p-2.5 rounded-surface border text-left flex flex-col gap-1.5 cursor-pointer transition-colors duration-150 ${
                            isViewed
                              ? 'border-primary bg-[var(--color-primary-soft)]'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${
                                isViewed
                                  ? 'bg-primary text-primary-contrast'
                                  : isDone
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {isDone ? (
                                <CheckIcon
                                  className="w-4 h-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                idx + 1
                              )}
                            </span>
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {stageLabel}
                            </span>
                          </div>
                          <span
                            className={`text-[11px] truncate ${
                              isViewed
                                ? 'font-semibold text-sky-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {subLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 4. Focused Level Curriculum Card (3 Side-by-Side Categories) */}
                <Card className="p-4 sm:p-5 flex flex-col gap-4 bg-white">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-control bg-primary text-primary-contrast font-bold text-sm inline-flex items-center justify-center shrink-0">
                        {viewedStage === 'starter' ? 'あ' : viewedStage}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                          {stageBadgeLabel}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
                          {t('study:courses.roadmap.curriculumSubtitle')}
                        </p>
                      </div>
                    </div>

                    <span className="h-8 px-3 rounded-full bg-sky-50 text-sky-800 text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums shrink-0">
                      <Square3Stack3DIcon
                        className="w-4 h-4"
                        aria-hidden="true"
                      />
                      <span>
                        {t('study:courses.roadmap.decksCount', {
                          count: stageStats.courseCount,
                        })}
                      </span>
                    </span>
                  </div>

                  {viewedStage === 'starter' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
                      {starterColumns.map((col, idx) => {
                        const styleKey =
                          STARTER_COLUMN_STYLES[idx] || 'vocabulary';
                        const theme = SUBJECT_THEME[styleKey];

                        return (
                          <div
                            key={col.title || idx}
                            className={`rounded-surface border ${theme.cardBorder} ${theme.headerBg} overflow-hidden flex flex-col`}
                          >
                            <div
                              className={`relative px-4 py-3.5 overflow-hidden ${theme.headerBg}`}
                            >
                              <img
                                src={theme.headerBgImg}
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-y-0 right-0 h-full w-auto max-w-none object-contain object-right pointer-events-none select-none"
                              />
                              <div className="relative z-10 flex items-center gap-3">
                                <span
                                  className={`w-10 h-10 rounded-control font-jp text-lg font-bold inline-flex items-center justify-center shrink-0 ${theme.kanaBg} ${theme.ink}`}
                                >
                                  {col.kana}
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                                    {col.title}
                                  </h3>
                                  <p className="text-xs text-slate-600 truncate">
                                    {col.desc}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="px-1 pb-1 flex flex-col gap-2 flex-1">
                              <div
                                className={`bg-white border ${theme.cardBorder} rounded-control p-3 flex flex-col justify-between gap-2.5 flex-1`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <h4 className="text-sm font-semibold text-slate-900">
                                      {col.cardTitle}
                                    </h4>
                                    <p className="text-xs text-slate-500 mt-1">
                                      {col.meta}
                                    </p>
                                  </div>
                                  <Badge variant="core">
                                    {t('study:courses.roadmap.starterShort')}
                                  </Badge>
                                </div>
                                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between">
                                  <span className="text-xs text-slate-400">
                                    {t('study:courses.roadmap.noDecksBadge')}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
                      {TYPE_GROUP_ORDER.map((typeKey) => {
                        const subjectCourses = stageCourses.filter(
                          (c) => c.card_type === typeKey
                        );
                        const theme =
                          SUBJECT_THEME[typeKey] || SUBJECT_THEME.vocabulary;

                        return (
                          <div
                            key={typeKey}
                            className={`rounded-surface border ${theme.cardBorder} ${theme.headerBg} overflow-hidden flex flex-col`}
                          >
                            {/* Pastel Category Header with Generated Background Illustration */}
                            <div
                              className={`relative px-4 py-3.5 overflow-hidden shrink-0 ${theme.headerBg}`}
                            >
                              <img
                                src={theme.headerBgImg}
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-y-0 right-0 h-full w-auto max-w-none object-contain object-right pointer-events-none select-none"
                              />
                              <div className="relative z-10 flex items-center gap-3">
                                <span
                                  className={`w-10 h-10 rounded-control font-jp text-lg font-bold inline-flex items-center justify-center shrink-0 ${theme.kanaBg} ${theme.ink}`}
                                >
                                  {theme.kana}
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                                    {t(
                                      `study:courses.typeSections.${typeKey}.title`
                                    )}
                                  </h3>
                                  <p className="text-xs text-slate-600 truncate">
                                    {t(
                                      `study:courses.typeSections.${typeKey}.desc`
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Column Decks */}
                            <div className="px-1 pb-1 flex flex-col gap-2 flex-1 min-h-0 lg:max-h-[440px] lg:overflow-y-auto overscroll-y-contain [scrollbar-width:thin]">
                              {subjectCourses.length === 0 ? (
                                <div
                                  className={`bg-white border ${theme.cardBorder} rounded-control p-3 flex-1 flex flex-col items-start justify-center gap-2.5`}
                                >
                                  <p className="text-xs text-slate-500">
                                    {t('study:courses.roadmap.stageEmpty')}
                                  </p>
                                  {canCreateCourse && (
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      onClick={() =>
                                        handleOpenCreate(viewedStage, typeKey)
                                      }
                                    >
                                      <PlusIcon
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        {t(
                                          'study:courses.roadmap.createForLevel',
                                          { level: viewedStage }
                                        )}
                                      </span>
                                    </Button>
                                  )}
                                </div>
                              ) : (
                              <div className="flex flex-col gap-2">
                                {subjectCourses.map((course) => {
                                  const prog = courseProgressMap[
                                    String(course.id)
                                  ] || {
                                    total: course.card_count ?? 0,
                                    studied: 0,
                                  };
                                  const focusTag = getCourseFocusTag(course);
                                  const canEditCourse = Boolean(
                                    course.can_edit ??
                                      (course.can_manage || course.is_owner)
                                  );
                                  const canDeleteCourse = Boolean(
                                    course.can_delete ??
                                      (course.can_manage || course.is_owner)
                                  );
                                  const isCompleted =
                                    prog.total > 0 && prog.studied >= prog.total;

                                  return (
                                    <div
                                      key={course.id}
                                      role="button"
                                      tabIndex={0}
                                      onClick={(e) => {
                                        if (e.target?.closest?.('button'))
                                          return;
                                        handleSelectCourseToStudy(course);
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.target?.closest?.('button'))
                                          return;
                                        if (
                                          e.key === 'Enter' ||
                                          e.key === ' '
                                        ) {
                                          e.preventDefault();
                                          handleSelectCourseToStudy(course);
                                        }
                                      }}
                                      className={`bg-white border ${theme.cardBorder} hover:border-sky-300 rounded-control p-3 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <h4 className="text-sm font-semibold text-slate-900 leading-snug">
                                            {course.title}
                                          </h4>
                                          <p className="text-xs text-slate-500 mt-1 tabular-nums truncate">
                                            {t('study:courses.cardsCount', {
                                              count: prog.total,
                                            })}
                                            {prog.studied > 0
                                              ? ` · ${
                                                  isCompleted
                                                    ? t(
                                                        'study:courses.roadmap.completedDeck',
                                                        { total: prog.total }
                                                      )
                                                    : t(
                                                        'study:courses.roadmap.inProgress',
                                                        {
                                                          studied: prog.studied,
                                                          total: prog.total,
                                                        }
                                                      )
                                                }`
                                              : course.description
                                                ? ` · ${course.description}`
                                                : ''}
                                          </p>
                                        </div>

                                        <div className="flex items-center gap-1 shrink-0">
                                          <Badge
                                            variant={getFocusBadgeVariant(
                                              focusTag
                                            )}
                                          >
                                            {t(
                                              `study:courses.focusTags.${focusTag}`
                                            )}
                                          </Badge>
                                          {!course.is_public && (
                                            <Badge variant="private">
                                              {t('study:courses.privateTag')}
                                            </Badge>
                                          )}
                                        </div>
                                      </div>

                                      <div
                                        className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <div className="flex items-center gap-1.5">
                                          {canEditCourse && (
                                            <Button
                                              variant="secondary"
                                              size="icon"
                                              className="sm:w-7 sm:h-7 w-7 h-7"
                                              onClick={() =>
                                                handleOpenEdit(course)
                                              }
                                              aria-label={t(
                                                'study:courses.editAria',
                                                { title: course.title }
                                              )}
                                            >
                                              <PencilSquareIcon
                                                className="w-4 h-4"
                                                aria-hidden="true"
                                              />
                                            </Button>
                                          )}
                                          {canDeleteCourse && (
                                            <Button
                                              variant="destructive"
                                              size="icon"
                                              className="sm:w-7 sm:h-7 w-7 h-7"
                                              onClick={() =>
                                                handleDeleteCourse(course)
                                              }
                                              aria-label={t(
                                                'study:courses.deleteAria',
                                                { title: course.title }
                                              )}
                                            >
                                              <TrashIcon
                                                className="w-4 h-4"
                                                aria-hidden="true"
                                              />
                                            </Button>
                                          )}
                                        </div>

                                        <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-sky-700 shrink-0">
                                          <span>
                                            {prog.studied > 0
                                              ? t('study:courses.resumeDeck')
                                              : t('study:courses.openDeck')}
                                          </span>
                                          <ArrowRightIcon
                                            className="w-4 h-4"
                                            aria-hidden="true"
                                          />
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>

                {/* 5. Bottom Encouragement Banner (Maneki-neko) */}
                <section className="rounded-surface bg-[var(--color-cheer-bg)] px-4 py-3 sm:px-6 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-full bg-white text-amber-500 inline-flex items-center justify-center shrink-0">
                      <LightBulbIcon
                        className="w-5 h-5"
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {t('study:courses.roadmap.cheerTitle')}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {stageStats.studiedCards > 0
                          ? t('study:courses.roadmap.cheerSubtitleActive', {
                              studied: stageStats.studiedCards,
                              total: stageStats.totalCards,
                              level: stageShortCode,
                            })
                          : t('study:courses.roadmap.cheerSubtitle')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4 shrink-0 self-end sm:self-auto">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate('/study')}
                      className="rounded-full bg-white border-slate-200/80"
                    >
                      <span>{t('study:courses.roadmap.viewProgress')}</span>
                      <ArrowRightIcon
                        className="w-4 h-4"
                        aria-hidden="true"
                      />
                    </Button>
                    <img
                      src={mascotManekiNekoImg}
                      alt=""
                      aria-hidden="true"
                      className="w-14 h-16 sm:w-16 sm:h-20 object-contain shrink-0 select-none -my-1.5"
                    />
                  </div>
                </section>
              </div>
            );
          })()}
        </div>
      )}
    </main>
  );
}
