import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpTrayIcon,
  SparklesIcon,
  ExclamationCircleIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import Modal from '../ui/Modal';
import { Button } from '../common';
import Input from '../ui/Input';
import SegmentedTabs from '../ui/SegmentedTabs';
import PillRadioGroup from '../ui/PillRadioGroup';
import RadioCardGroup from '../ui/RadioCardGroup';
import CollapsibleSection from '../ui/CollapsibleSection';
import ShadowingVideoPreview from '../ui/ShadowingVideoPreview';
import { YouTubeLogoSvg } from '../ui/SvgIcons';
import { JLPT_PILL_OPTIONS } from '../../constants/cards';
import {
  createShadowingVideo,
  extractTranscript,
  uploadDirectToCloudinary,
} from '../../services/shadowingApi';
import {
  readFormDraft,
  clearFormDraft,
  useFormDraft,
} from '../../hooks/useFormDraft';

const TOPIC_CHOICES = [
  { value: 'life', labelKey: 'shadowing:topics.life' },
  { value: 'conversation', labelKey: 'shadowing:topics.conversation' },
  { value: 'business', labelKey: 'shadowing:topics.business' },
  { value: 'news', labelKey: 'shadowing:topics.news' },
  { value: 'culture', labelKey: 'shadowing:topics.culture' },
];

const ADD_VIDEO_DRAFT_KEY = 'jb_shadowing_add_video_draft';
const REQUIRED_MARK = (
  <span className="text-red-600 ml-0.5" aria-hidden="true">
    *
  </span>
);

/**
 * Modal for adding YouTube or uploaded Shadowing audio/video lessons.
 */
export default function AddVideoModal({
  isOpen,
  onClose,
  onSuccess,
  currentUser = null,
}) {
  const { t } = useTranslation(['shadowing', 'study', 'common']);
  const [savedDraft] = useState(() => readFormDraft(ADD_VIDEO_DRAFT_KEY));
  const [sourceType, setSourceType] = useState(
    () => savedDraft?.sourceType || 'youtube'
  );
  const [transcriptMode, setTranscriptMode] = useState(
    () => savedDraft?.transcriptMode || 'auto'
  );
  const [youtubeUrl, setYoutubeUrl] = useState(
    () => savedDraft?.youtubeUrl || ''
  );
  const [mediaFile, setMediaFile] = useState(null);
  const [title, setTitle] = useState(() => savedDraft?.title || '');
  const [enTitle, setEnTitle] = useState(() => savedDraft?.enTitle || '');
  const [showEnTitle, setShowEnTitle] = useState(() =>
    Boolean(savedDraft?.enTitle)
  );
  const [topic, setTopic] = useState(() => savedDraft?.topic || 'life');
  const [level, setLevel] = useState(() => savedDraft?.level || 'N3');
  const [isPublic, setIsPublic] = useState(() =>
    typeof savedDraft?.isPublic === 'boolean' ? savedDraft.isPublic : true
  );

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState(
    () => savedDraft?.extractedData || null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const hasVideoDraft = Boolean(
    youtubeUrl.trim() || title.trim() || enTitle.trim() || extractedData
  );

  const videoDraftValue = useMemo(
    () => ({
      sourceType,
      transcriptMode,
      youtubeUrl,
      title,
      enTitle,
      topic,
      level,
      isPublic,
      extractedData,
    }),
    [
      sourceType,
      transcriptMode,
      youtubeUrl,
      title,
      enTitle,
      topic,
      level,
      isPublic,
      extractedData,
    ]
  );

  useFormDraft({
    storageKey: ADD_VIDEO_DRAFT_KEY,
    value: videoDraftValue,
    enabled: isOpen,
    shouldPersist: hasVideoDraft,
  });

  const topicOptions = useMemo(
    () =>
      TOPIC_CHOICES.map((opt) => ({
        value: opt.value,
        label: t(opt.labelKey),
      })),
    [t]
  );

  const activeTopicLabel = useMemo(
    () => topicOptions.find((opt) => opt.value === topic)?.label || '',
    [topicOptions, topic]
  );

  const processingOptions = useMemo(
    () => [
      { value: 'auto', label: t('shadowing:addVideoModal.processingAuto') },
      { value: 'manual', label: t('shadowing:addVideoModal.processingManual') },
    ],
    [t]
  );

  const resetForm = () => {
    clearFormDraft(ADD_VIDEO_DRAFT_KEY);
    setYoutubeUrl('');
    setMediaFile(null);
    setTitle('');
    setEnTitle('');
    setShowEnTitle(false);
    setTopic('life');
    setLevel('N3');
    setIsPublic(true);
    setTranscriptMode('auto');
    setExtractedData(null);
    setErrorMessage('');
    setIsExtracting(false);
    setIsSubmitting(false);
    setUploadProgress(0);
  };

  const handleClose = () => {
    if (isExtracting || isSubmitting) return;
    setErrorMessage('');
    onClose?.();
  };

  const handleExtractTranscript = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsExtracting(true);

    try {
      let payload;
      if (sourceType === 'youtube') {
        if (!youtubeUrl.trim()) {
          throw new Error(t('shadowing:addVideoModal.errors.missingYoutubeUrl'));
        }
        payload = {
          source_type: 'youtube',
          youtube_url: youtubeUrl.trim(),
        };
      } else {
        if (!mediaFile) {
          throw new Error(t('shadowing:addVideoModal.errors.missingMediaFile'));
        }
        const formData = new FormData();
        formData.append('media_file', mediaFile);
        formData.append('source_type', 'upload');
        payload = formData;
      }

      const result = await extractTranscript(payload);
      setExtractedData(result);

      if (!title && sourceType === 'upload' && mediaFile) {
        setTitle(mediaFile.name.replace(/\.[^/.]+$/, ''));
      }
    } catch (err) {
      setErrorMessage(
        err.message || t('shadowing:addVideoModal.errors.extractFailed')
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleCreateVideo = async () => {
    if (sourceType === 'youtube' && !youtubeUrl.trim()) {
      setErrorMessage(t('shadowing:addVideoModal.errors.missingYoutubeUrl'));
      return;
    }
    if (sourceType === 'upload' && !mediaFile) {
      setErrorMessage(t('shadowing:addVideoModal.errors.missingMediaFile'));
      return;
    }
    if (!title.trim()) {
      setErrorMessage(t('shadowing:addVideoModal.errors.missingTitle'));
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const normalizedExercises = (extractedData?.exercises || []).map((ex) => ({
        ...ex,
        options: Array.isArray(ex.options) ? ex.options.slice(0, 6) : [],
      }));
      const translationsPayload = enTitle.trim()
        ? { en: { title: enTitle.trim() } }
        : null;

      let payload;
      if (sourceType === 'youtube') {
        payload = {
          title: title.trim(),
          ...(translationsPayload ? { translations: translationsPayload } : {}),
          topic,
          level,
          media_source: 'youtube',
          youtube_url: youtubeUrl.trim(),
          youtube_id: extractedData?.youtube_id || '',
          duration_seconds: extractedData?.duration_seconds || 0,
          is_public: isPublic,
          segments: extractedData?.segments || [],
          exercises: normalizedExercises,
        };
      } else {
        let mediaUrl = '';
        let cloudinaryPublicId = '';
        let durationSec = Number(extractedData?.duration_seconds || 0);
        let thumbUrl = '';

        if (mediaFile) {
          try {
            const cRes = await uploadDirectToCloudinary(mediaFile, {
              onProgress: (pct) => setUploadProgress(pct),
            });
            mediaUrl = cRes.secure_url || cRes.url || '';
            cloudinaryPublicId = cRes.public_id || '';
            if (cRes.duration && !durationSec) {
              durationSec = Math.round(cRes.duration);
            }
            if (cRes.secure_url) {
              thumbUrl = cRes.secure_url.replace(/\.[^/.]+$/, '.jpg');
            }
          } catch (cErr) {
            console.warn(
              'Direct Cloudinary upload fallback to server form upload:',
              cErr
            );
          }
        }

        if (mediaUrl) {
          payload = {
            title: title.trim(),
            ...(translationsPayload ? { translations: translationsPayload } : {}),
            topic,
            level,
            media_source: 'upload',
            media_url: mediaUrl,
            cloudinary_public_id: cloudinaryPublicId,
            thumbnail_url: thumbUrl,
            duration_seconds: durationSec,
            is_public: isPublic,
            segments: extractedData?.segments || [],
            exercises: normalizedExercises,
          };
        } else {
          const formData = new FormData();
          formData.append('title', title.trim());
          if (translationsPayload) {
            formData.append('translations', JSON.stringify(translationsPayload));
          }
          formData.append('topic', topic);
          formData.append('level', level);
          formData.append('media_source', 'upload');
          formData.append('media_file', mediaFile);
          formData.append('is_public', isPublic ? 'true' : 'false');
          if (durationSec) {
            formData.append('duration_seconds', String(durationSec));
          }
          if (extractedData?.segments) {
            formData.append('segments', JSON.stringify(extractedData.segments));
          }
          formData.append('exercises', JSON.stringify(normalizedExercises));
          payload = formData;
        }
      }

      const created = await createShadowingVideo(payload);
      resetForm();
      onSuccess?.(created);
      onClose?.();
    } catch (err) {
      setErrorMessage(
        err.message || t('shadowing:addVideoModal.errors.createFailed')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmitVideo =
    Boolean(title.trim()) &&
    (transcriptMode === 'manual' || Boolean(extractedData));

  return (
    <Modal
      isOpen={isOpen}
      onClose={isExtracting || isSubmitting ? undefined : handleClose}
      maxWidthClass="max-w-2xl"
      titleId="add-video-modal-title"
      title={t('shadowing:addVideoModal.title')}
      closeAriaLabel={t('shadowing:addVideoModal.closeAria')}
      headerClassName="bg-[var(--color-hero-cream)]/60 border-[var(--color-brand-yellow-border)]"
      footer={
        <>
          <div>
            {hasVideoDraft && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isExtracting || isSubmitting}
                onClick={resetForm}
              >
                {t('common:actions.discardDraft')}
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isExtracting || isSubmitting}
              onClick={handleClose}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isSubmitting || isExtracting || !canSubmitVideo}
              onClick={handleCreateVideo}
            >
              <PlusIcon className="w-4 h-4" aria-hidden="true" />
              <span>
                {isSubmitting
                  ? uploadProgress > 0 && uploadProgress < 100
                    ? t('shadowing:addVideoModal.uploadingCloudinary', {
                        percent: uploadProgress,
                      })
                    : t('shadowing:addVideoModal.submitting')
                  : t('shadowing:addVideoModal.submitAction')}
              </span>
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedTabs
            size="sm"
            ariaLabel={t('shadowing:addVideoModal.sourceAria')}
            activeTab={sourceType}
            onChange={(val) => {
              setSourceType(val);
              setExtractedData(null);
              setErrorMessage('');
            }}
            tabs={[
              {
                id: 'youtube',
                label: t('shadowing:addVideoModal.youtubeTab'),
                icon: YouTubeLogoSvg,
              },
              {
                id: 'upload',
                label: t('shadowing:addVideoModal.uploadTab'),
                icon: ArrowUpTrayIcon,
              },
            ]}
          />

          {currentUser && (
            <SegmentedTabs
              size="xs"
              ariaLabel={t('shadowing:addVideoModal.visibilityLabel')}
              activeTab={isPublic ? 'public' : 'private'}
              onChange={(val) => setIsPublic(val === 'public')}
              tabs={[
                { id: 'public', label: t('shadowing:addVideoModal.publicOption') },
                { id: 'private', label: t('shadowing:addVideoModal.privateOption') },
              ]}
            />
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3 bg-red-50 border border-red-200 rounded-control flex flex-col gap-2 text-xs sm:text-sm text-red-800"
          >
            <div className="flex items-start gap-2">
              <ExclamationCircleIcon
                className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
            {((sourceType === 'upload' && mediaFile) ||
              (sourceType === 'youtube' && youtubeUrl)) &&
              !extractedData && (
                <div className="flex justify-end pt-1 border-t border-red-200/60">
                  <button
                    type="button"
                    onClick={() => {
                      setTranscriptMode('manual');
                      if (!title) {
                        if (sourceType === 'upload' && mediaFile) {
                          setTitle(mediaFile.name.replace(/\.[^/.]+$/, ''));
                        } else if (sourceType === 'youtube') {
                          setTitle('Shadowing Lesson');
                        }
                      }
                      setErrorMessage('');
                    }}
                    className="text-xs font-semibold text-sky-700 hover:text-sky-800 underline cursor-pointer"
                  >
                    {t('shadowing:addVideoModal.skipExtractAction')}
                  </button>
                </div>
              )}
          </div>
        )}

        {/* Source URL / File + Extract */}
        <form onSubmit={handleExtractTranscript} className="space-y-2.5">
          {sourceType === 'youtube' ? (
            <div>
              <label
                htmlFor="youtube-url-input"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {t('shadowing:addVideoModal.youtubeUrlLabel')}
                {REQUIRED_MARK}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="youtube-url-input"
                  name="youtube_url"
                  type="url"
                  required
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value);
                    if (extractedData) setExtractedData(null);
                  }}
                  className="flex-1"
                />
                {transcriptMode === 'auto' && (
                  <Button
                    type="submit"
                    variant={extractedData ? 'secondary' : 'primary'}
                    size="md"
                    disabled={isExtracting}
                    className="shrink-0"
                  >
                    <SparklesIcon className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isExtracting
                        ? t('shadowing:addVideoModal.extracting')
                        : t('shadowing:addVideoModal.extractAction')}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="media-file-input"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  {t('shadowing:addVideoModal.mediaFileLabel')}
                  {REQUIRED_MARK}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="media-file-input"
                    type="file"
                    accept="audio/*,video/*"
                    onChange={(e) => {
                      const nextFile = e.target.files[0] || null;
                      setMediaFile(nextFile);
                      if (extractedData) setExtractedData(null);
                      if (!title && nextFile) {
                        setTitle(nextFile.name.replace(/\.[^/.]+$/, ''));
                      }
                    }}
                    className="flex-1 min-h-10 px-3.5 py-2 rounded-control border border-slate-200 bg-white hover:border-slate-300 text-sm text-slate-700 file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-medium file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                  />
                  {transcriptMode === 'auto' && (
                    <Button
                      type="submit"
                      variant={extractedData ? 'secondary' : 'primary'}
                      size="md"
                      disabled={isExtracting}
                      className="shrink-0"
                    >
                      <SparklesIcon className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isExtracting
                          ? t('shadowing:addVideoModal.extracting')
                          : t('shadowing:addVideoModal.extractAction')}
                      </span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Always-visible Live Video Preview */}
        <ShadowingVideoPreview
          title={title}
          onTitleChange={setTitle}
          titleInvalid={Boolean(errorMessage && !title.trim())}
          youtubeUrl={sourceType === 'youtube' ? youtubeUrl : ''}
          youtubeId={extractedData?.youtube_id || ''}
          level={level}
          topicLabel={activeTopicLabel}
          isPublic={isPublic}
          durationSeconds={extractedData?.duration_seconds || 0}
          extracted={Boolean(extractedData)}
          segmentsCount={
            extractedData?.total_segments ?? extractedData?.segments?.length ?? 0
          }
          exercisesCount={
            extractedData?.total_exercises ?? extractedData?.exercises?.length ?? 0
          }
          manualMode={transcriptMode === 'manual'}
        />

        {/* Optional English Title */}
        <CollapsibleSection
          title={
            showEnTitle
              ? t('study:cardForm.hideAdvancedDetails')
              : t('study:cardForm.showAdvancedDetails')
          }
          expanded={showEnTitle}
          onToggle={() => setShowEnTitle((prev) => !prev)}
          hasIndicator={Boolean(enTitle.trim())}
        >
          <div>
            <label
              htmlFor="video-title-en-input"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t('shadowing:addVideoModal.titleEnLabel')}
            </label>
            <Input
              id="video-title-en-input"
              value={enTitle}
              onChange={(e) => setEnTitle(e.target.value)}
              placeholder={t('shadowing:addVideoModal.titleEnPlaceholder')}
            />
          </div>
        </CollapsibleSection>

        {/* JLPT Level & Topic Pills */}
        <div className="space-y-3">
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              {t('shadowing:addVideoModal.levelLabel')}
            </span>
            <PillRadioGroup
              size="sm"
              ariaLabel={t('shadowing:addVideoModal.levelLabel')}
              value={level}
              onChange={setLevel}
              options={JLPT_PILL_OPTIONS}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              {t('shadowing:addVideoModal.topicLabel')}
            </span>
            <PillRadioGroup
              size="sm"
              ariaLabel={t('shadowing:addVideoModal.topicLabel')}
              value={topic}
              onChange={setTopic}
              options={topicOptions}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              {t('shadowing:addVideoModal.processingLabel')}
            </span>
            <RadioCardGroup
              ariaLabel={t('shadowing:addVideoModal.processingLabel')}
              value={transcriptMode}
              onChange={setTranscriptMode}
              options={processingOptions}
            />
          </div>
        </div>

        {/* Upload progress */}
        {isSubmitting && uploadProgress > 0 && uploadProgress < 100 && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
              <span>
                {t('shadowing:addVideoModal.uploadingCloudinary', {
                  percent: uploadProgress,
                })}
              </span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-sky-600 h-full transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
