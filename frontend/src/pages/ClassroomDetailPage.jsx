import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ClipboardDocumentIcon,
  ArrowPathIcon,
  TrashIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import CommonTable from '../components/ui/CommonTable';
import EmptyState from '../components/ui/EmptyState';
import SegmentedTabs from '../components/ui/SegmentedTabs';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import Checkbox from '../components/ui/Checkbox';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import { DateTimePicker } from '../components/common';
import { useToast } from '../context/useToast';
import { fetchCourses } from '../services/api';
import { fetchShadowingVideos } from '../services/shadowingApi';
import {
  fetchClassroomDetail,
  fetchClassroomContent,
  fetchClassroomMembers,
  fetchClassroomProgress,
  updateClassroom,
  deleteClassroom,
  regenerateClassroomCode,
  updateClassroomMember,
  removeClassroomMember,
  attachClassroomContent,
  detachClassroomContent,
} from '../services/classroomApi';
import { formatDate } from '../utils/formatters';

function toLocalInputValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function ClassroomDetailPage() {
  const { classroomId } = useParams();
  const { t } = useTranslation(['classrooms', 'common']);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [classroom, setClassroom] = useState(null);
  const [content, setContent] = useState({ courses: [], videos: [] });
  const [members, setMembers] = useState([]);
  const [progress, setProgress] = useState({ summary: {}, results: [] });
  const [activeTab, setActiveTab] = useState('content');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [settingsForm, setSettingsForm] = useState({
    name: '',
    description: '',
    invite_enabled: true,
    require_approval: true,
    invite_max_uses: '',
    invite_expires_at: '',
  });
  const [saving, setSaving] = useState(false);

  const [attachMode, setAttachMode] = useState(null); // 'course' | 'video' | null
  const [availableItems, setAvailableItems] = useState([]);
  const [loadingAttach, setLoadingAttach] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const applyClassroomData = useCallback(async (cls) => {
    setClassroom(cls);
    setSettingsForm({
      name: cls.name || '',
      description: cls.description || '',
      invite_enabled: Boolean(cls.invite_enabled),
      require_approval: Boolean(cls.require_approval),
      invite_max_uses: cls.invite_max_uses != null ? String(cls.invite_max_uses) : '',
      invite_expires_at: toLocalInputValue(cls.invite_expires_at),
    });

    if (cls.my_status !== 'pending') {
      const contentData = await fetchClassroomContent(classroomId);
      setContent(contentData || { courses: [], videos: [] });
    }
    if (cls.is_manager) {
      const [memData, progData] = await Promise.all([
        fetchClassroomMembers(classroomId),
        fetchClassroomProgress(classroomId),
      ]);
      setMembers(Array.isArray(memData) ? memData : []);
      setProgress(progData || { summary: {}, results: [] });
    }
  }, [classroomId]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cls = await fetchClassroomDetail(classroomId);
      await applyClassroomData(cls);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [classroomId, applyClassroomData]);

  useEffect(() => {
    document.title = classroom?.name
      ? `${classroom.name} — ${t('common:app.name')}`
      : `${t('classrooms:title')} — ${t('common:app.name')}`;
  }, [classroom?.name, t]);

  useEffect(() => {
    let active = true;
    fetchClassroomDetail(classroomId)
      .then(async (cls) => {
        if (!active) return;
        await applyClassroomData(cls);
        if (active) setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
  return () => {
      active = false;
    };
  }, [classroomId, applyClassroomData]);

  const tabs = useMemo(() => {
    const base = [{ id: 'content', label: t('classrooms:tabs.content') }];
    if (classroom?.is_manager) {
      base.push({ id: 'members', label: t('classrooms:tabs.members') });
      base.push({ id: 'settings', label: t('classrooms:tabs.settings') });
    }
    return base;
  }, [classroom?.is_manager, t]);

  const pendingMembers = useMemo(
    () => members.filter((m) => m.status === 'pending'),
    [members]
  );
  const progressByUserId = useMemo(() => {
    const map = {};
    for (const row of progress.results || []) {
      map[row.user_id] = row;
    }
    return map;
  }, [progress.results]);

  const inviteLink = classroom?.invite_code
    ? `${window.location.origin}/join/${classroom.invite_code}`
    : '';

  const copyText = async (text, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg, 'success');
    } catch {
      showToast(t('common:actions.retry'), 'error');
    }
  };

  const handleApprove = async (memberId) => {
    try {
      await updateClassroomMember(classroomId, memberId, { status: 'active' });
      showToast(t('classrooms:messages.memberApproved'), 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemove = async (memberId) => {
    try {
      await removeClassroomMember(classroomId, memberId);
      showToast(t('classrooms:messages.memberRemoved'), 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRegenerate = async () => {
    try {
      const res = await regenerateClassroomCode(classroomId);
      setClassroom((prev) =>
        prev
          ? {
              ...prev,
              invite_code: res.invite_code,
              invite_uses_count: res.invite_uses_count,
              is_invite_exhausted: false,
            }
          : prev
      );
      showToast(t('classrooms:messages.codeRegenerated'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settingsForm.name.trim()) return;
    setSaving(true);
    try {
      const updated = await updateClassroom(classroomId, {
        name: settingsForm.name.trim(),
        description: settingsForm.description.trim(),
        invite_enabled: settingsForm.invite_enabled,
        require_approval: settingsForm.require_approval,
        invite_max_uses: settingsForm.invite_max_uses
          ? Number(settingsForm.invite_max_uses)
          : null,
        invite_expires_at: settingsForm.invite_expires_at
          ? new Date(settingsForm.invite_expires_at).toISOString()
          : null,
      });
      setClassroom(updated);
      setSettingsForm({
        name: updated.name || '',
        description: updated.description || '',
        invite_enabled: Boolean(updated.invite_enabled),
        require_approval: Boolean(updated.require_approval),
        invite_max_uses: updated.invite_max_uses != null ? String(updated.invite_max_uses) : '',
        invite_expires_at: toLocalInputValue(updated.invite_expires_at),
      });
      showToast(t('classrooms:messages.updated'), 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClassroom = async () => {
    setDeleting(true);
    try {
      await deleteClassroom(classroomId);
      setIsDeleteOpen(false);
      showToast(t('classrooms:messages.deleted'), 'success');
      navigate('/classrooms');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openAttachModal = async (mode) => {
    setAttachMode(mode);
    setAvailableItems([]);
    setLoadingAttach(true);
    try {
      if (mode === 'course') {
        const list = await fetchCourses();
        const attached = new Set((content.courses || []).map((c) => c.id));
        setAvailableItems(
          (Array.isArray(list) ? list : list?.results || []).filter(
            (c) => !attached.has(c.id)
          )
        );
      } else {
        const list = await fetchShadowingVideos();
        const attached = new Set((content.videos || []).map((v) => v.id));
        setAvailableItems(
          (Array.isArray(list) ? list : list?.results || []).filter(
            (v) => !attached.has(v.id)
          )
        );
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingAttach(false);
    }
  };

  const handleAttach = async (itemId) => {
    try {
      const payload =
        attachMode === 'course' ? { course_id: itemId } : { video_id: itemId };
      await attachClassroomContent(classroomId, payload);
      showToast(t('classrooms:messages.contentUpdated'), 'success');
      setAttachMode(null);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDetach = async (mode, itemId) => {
    try {
      const payload =
        mode === 'course' ? { course_id: itemId } : { video_id: itemId };
      await detachClassroomContent(classroomId, payload);
      showToast(t('classrooms:messages.contentUpdated'), 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const memberColumns = [
    {
      key: 'username',
      header: t('classrooms:table.student'),
      render: (row) => (
        <div className="min-w-0">
          <div className="text-sm font-medium text-slate-900 truncate">
            {row.username}
          </div>
          <div className="text-xs text-slate-500 truncate">{row.email}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('classrooms:table.status'),
      render: (row) => (
        <Badge
          variant={
            row.status === 'active'
              ? 'success'
              : row.status === 'pending'
                ? 'warning'
                : 'default'
          }
        >
          {t(`classrooms:status.${row.status}`)}
        </Badge>
      ),
    },
    {
      key: 'cards',
      header: t('classrooms:table.cardsProgress'),
      align: 'right',
      render: (row) => {
        const p = progressByUserId[row.user];
        if (!p) return <span className="text-xs text-slate-400">—</span>;
  return (
          <span className="text-sm tabular-nums text-slate-700">
            {p.reviewed_cards} / {p.total_cards}
          </span>
        );
      },
    },
    {
      key: 'completion',
      header: t('classrooms:table.completion'),
      render: (row) => {
        const p = progressByUserId[row.user];
        if (!p) return <span className="text-xs text-slate-400">—</span>;
  return (
          <div className="min-w-[100px] flex items-center gap-2">
            <ProgressBar value={p.completion_pct} className="flex-1" />
            <span className="text-xs tabular-nums text-slate-700 w-9 text-right">
              {p.completion_pct}%
            </span>
          </div>
        );
      },
    },
    {
      key: 'videos',
      header: t('classrooms:table.videos'),
      align: 'right',
      render: (row) => {
        const p = progressByUserId[row.user];
        if (!p) return <span className="text-xs text-slate-400">—</span>;
  return (
          <span className="text-sm tabular-nums text-slate-700">
            {p.videos_started} / {p.total_videos}
          </span>
        );
      },
    },
    {
      key: 'lastActive',
      header: t('classrooms:table.lastActive'),
      render: (row) => {
        const p = progressByUserId[row.user];
  return (
          <span className="text-xs text-slate-600 tabular-nums">
            {p?.last_active_at
              ? formatDate(p.last_active_at)
              : t('classrooms:table.never')}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: t('classrooms:table.actions'),
      align: 'right',
      render: (row) =>
        row.user === classroom?.teacher ? null : (
          <div className="inline-flex items-center gap-1.5">
            {row.status === 'pending' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleApprove(row.id)}
              >
                {t('classrooms:actions.approve')}
              </Button>
            )}
            {row.status !== 'removed' && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => handleRemove(row.id)}
              >
                {t('classrooms:actions.remove')}
              </Button>
            )}
          </div>
        ),
    },
  ];

  const datePickerLabels = {
    placeholder: t('classrooms:dateTimePicker.placeholder'),
    today: t('classrooms:dateTimePicker.today'),
    clear: t('classrooms:dateTimePicker.clear'),
    done: t('classrooms:dateTimePicker.done'),
    time: t('classrooms:dateTimePicker.time'),
    hourLabel: t('classrooms:dateTimePicker.hourLabel'),
    minuteLabel: t('classrooms:dateTimePicker.minuteLabel'),
    prevMonth: t('classrooms:dateTimePicker.prevMonth'),
    nextMonth: t('classrooms:dateTimePicker.nextMonth'),
    close: t('classrooms:dateTimePicker.close'),
    monthNames: t('classrooms:dateTimePicker.monthNames', { returnObjects: true }),
    weekdays: t('classrooms:dateTimePicker.weekdays', { returnObjects: true }),
  };
  const datePickerPresets = [
    { label: t('classrooms:dateTimePicker.preset24h'), offsetHours: 24 },
    { label: t('classrooms:dateTimePicker.preset7d'), offsetHours: 24 * 7 },
    { label: t('classrooms:dateTimePicker.preset30d'), offsetHours: 24 * 30 },
  ];

  if (loading) {
  return (
      <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex flex-col gap-3.5 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 rounded-control" />
        <div className="h-10 w-80 bg-slate-100 rounded-full" />
        <div className="h-48 w-full bg-white border border-slate-200 rounded-surface" />
      </main>
    );
  }

  if (error || !classroom) {
  return (
      <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex flex-col gap-3">
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm text-red-600">{error}</p>
          <Link
            to="/classrooms"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 hover:underline"
          >
            {t('common:actions.back')}
          </Link>
        </Card>
      </main>
    );
  }

  return (
    <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex flex-col gap-3.5 sm:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to="/classrooms"
            aria-label={t('common:actions.back')}
            className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center shrink-0 hover:bg-slate-50 transition-colors duration-150"
          >
            <ArrowLeftIcon className="w-4 h-4" aria-hidden="true" />
          </Link>
          <h1 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight truncate">
            {classroom.name}
          </h1>
          <Badge variant="default">{classroom.level}</Badge>
        </div>

        {classroom.is_manager && classroom.invite_code && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                copyText(inviteLink, t('classrooms:messages.linkCopied'))
              }
            >
              <ClipboardDocumentIcon className="w-4 h-4" aria-hidden="true" />
              {t('classrooms:actions.copyInviteLink')}
            </Button>
          </div>
        )}
      </div>

      {classroom.my_status === 'pending' && !classroom.is_manager ? (
        <EmptyState
          title={t('classrooms:status.pending')}
          description={t('classrooms:empty.pendingNotice')}
        />
      ) : (
        <>
          <SegmentedTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            size="sm"
          />

          {activeTab === 'content' && (
            <div className="space-y-4">
              {classroom.is_manager && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openAttachModal('course')}
                  >
                    <PlusIcon className="w-4 h-4" aria-hidden="true" />
                    {t('classrooms:actions.attachCourse')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openAttachModal('video')}
                  >
                    <PlusIcon className="w-4 h-4" aria-hidden="true" />
                    {t('classrooms:actions.attachVideo')}
                  </Button>
                </div>
              )}

              {content.courses.length === 0 && content.videos.length === 0 ? (
                <EmptyState title={t('classrooms:empty.noContent')} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {content.courses.map((course) => (
                    <Card
                      key={`course-${course.id}`}
                      className="p-3.5 sm:p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900">
                            {course.title}
                          </h3>
                          <Badge variant="default">{course.level}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {course.card_count ?? 0} {t('classrooms:stats.cards')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/study?course=${course.id}`}
                          className="text-xs font-medium text-sky-700 hover:underline"
                        >
                          {t('common:nav.study')}
                        </Link>
                        {classroom.is_manager && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDetach('course', course.id)}
                          >
                            {t('classrooms:actions.detach')}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}

                  {content.videos.map((video) => (
                    <Card
                      key={`video-${video.id}`}
                      className="p-3.5 sm:p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">
                            {video.title}
                          </h3>
                          <Badge variant="default">{video.level}</Badge>
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {video.total_segments ?? 0} {t('classrooms:stats.segments')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/shadowing/${video.id}`}
                          className="text-xs font-medium text-sky-700 hover:underline"
                        >
                          {t('common:nav.shadowing')}
                        </Link>
                        {classroom.is_manager && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDetach('video', video.id)}
                          >
                            {t('classrooms:actions.detach')}
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'members' && classroom.is_manager && (
            <div className="space-y-3">
              {pendingMembers.length > 0 && (
                <div className="px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-surface text-xs font-medium text-amber-800 tabular-nums">
                  {pendingMembers.length} {t('classrooms:stats.pending')}
                </div>
              )}

              <CommonTable
                columns={memberColumns}
                data={members.filter((m) => m.status !== 'removed')}
                getRowKey={(row) => row.id}
                emptyState={<EmptyState title={t('classrooms:empty.noMembers')} />}
                renderMobileRow={(row) => {
                  const p = progressByUserId[row.user];
  return (
                    <div className="p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {row.username}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {row.email}
                          </div>
                        </div>
                        <Badge
                          variant={row.status === 'active' ? 'success' : 'warning'}
                        >
                          {t(`classrooms:status.${row.status}`)}
                        </Badge>
                      </div>
                      {p && (
                        <div className="flex items-center gap-2">
                          <ProgressBar value={p.completion_pct} className="flex-1" />
                          <span className="text-xs tabular-nums text-slate-700">
                            {p.completion_pct}%
                          </span>
                        </div>
                      )}
                      {row.user !== classroom.teacher && (
                        <div className="flex items-center gap-2 pt-1">
                          {row.status === 'pending' && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleApprove(row.id)}
                            >
                              {t('classrooms:actions.approve')}
                            </Button>
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleRemove(row.id)}
                          >
                            {t('classrooms:actions.remove')}
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
            </div>
          )}

          {activeTab === 'settings' && classroom.is_manager && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              <Card className="p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900">
                    {t('classrooms:fields.inviteCode')}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    {!classroom.invite_enabled && (
                      <Badge variant="warning">
                        {t('classrooms:status.inviteLocked')}
                      </Badge>
                    )}
                    {classroom.is_invite_expired && (
                      <Badge variant="danger">
                        {t('classrooms:status.inviteExpired')}
                      </Badge>
                    )}
                    {classroom.is_invite_exhausted && (
                      <Badge variant="danger">
                        {t('classrooms:status.inviteFull')}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[140px] bg-slate-50 border border-slate-200 rounded-control px-3.5 py-2 text-sm font-semibold tracking-widest text-slate-900 tabular-nums">
                    {classroom.invite_code}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      copyText(
                        classroom.invite_code,
                        t('classrooms:messages.codeCopied')
                      )
                    }
                  >
                    {t('classrooms:actions.copyCode')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleRegenerate}
                  >
                    <ArrowPathIcon className="w-4 h-4" aria-hidden="true" />
                    {t('classrooms:actions.regenerateCode')}
                  </Button>
                </div>

                <div className="text-xs text-slate-600 tabular-nums">
                  {t('classrooms:stats.uses')}: {classroom.invite_uses_count ?? 0}
                  {classroom.invite_max_uses != null
                    ? ` / ${classroom.invite_max_uses}`
                    : ''}
                </div>
              </Card>

              <Card className="p-4">
                <form onSubmit={handleSaveSettings} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="edit-cls-name"
                      className="block text-xs font-medium text-slate-700"
                    >
                      {t('classrooms:fields.name')}
                    </label>
                    <Input
                      id="edit-cls-name"
                      value={settingsForm.name}
                      onChange={(e) =>
                        setSettingsForm((p) => ({ ...p, name: e.target.value }))
                      }
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="edit-cls-desc"
                      className="block text-xs font-medium text-slate-700"
                    >
                      {t('classrooms:fields.description')}
                    </label>
                    <Textarea
                      id="edit-cls-desc"
                      rows={2}
                      value={settingsForm.description}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit-cls-max"
                        className="block text-xs font-medium text-slate-700"
                      >
                        {t('classrooms:fields.inviteMaxUses')}
                      </label>
                      <Input
                        id="edit-cls-max"
                        type="number"
                        min="1"
                        value={settingsForm.invite_max_uses}
                        onChange={(e) =>
                          setSettingsForm((p) => ({
                            ...p,
                            invite_max_uses: e.target.value,
                          }))
                        }
                        placeholder={t('classrooms:fields.inviteMaxUsesPlaceholder')}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="edit-cls-exp"
                        className="block text-xs font-medium text-slate-700"
                      >
                        {t('classrooms:fields.inviteExpiresAt')}
                      </label>
                      <DateTimePicker
                        id="edit-cls-exp"
                        value={settingsForm.invite_expires_at}
                        onChange={(val) =>
                          setSettingsForm((p) => ({
                            ...p,
                            invite_expires_at: val,
                          }))
                        }
                        labels={datePickerLabels}
                        presets={datePickerPresets}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <Checkbox
                      checked={Boolean(settingsForm.invite_enabled)}
                      onChange={(e) =>
                        setSettingsForm((p) => ({ ...p, invite_enabled: e.target.checked }))
                      }
                      label={t('classrooms:fields.inviteEnabled')}
                    />
                    <Checkbox
                      checked={Boolean(settingsForm.require_approval)}
                      onChange={(e) =>
                        setSettingsForm((p) => ({
                          ...p,
                          require_approval: e.target.checked,
                        }))
                      }
                      label={t('classrooms:fields.requireApproval')}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setIsDeleteOpen(true)}
                    >
                      <TrashIcon className="w-4 h-4" aria-hidden="true" />
                      {t('classrooms:actions.deleteClass')}
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={saving}
                    >
                      {saving
                        ? t('common:actions.saving')
                        : t('common:actions.saveChanges')}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={Boolean(attachMode)}
        onClose={() => setAttachMode(null)}
        title={
          attachMode === 'course'
            ? t('classrooms:actions.attachCourse')
            : t('classrooms:actions.attachVideo')
        }
        closeAriaLabel={t('common:actions.closeDialog')}
        maxWidthClass="max-w-lg"
        responsiveBottomSheet
      >
        {loadingAttach ? (
          <div className="py-6 space-y-2.5 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded-control" />
            ))}
          </div>
        ) : availableItems.length === 0 ? (
          <EmptyState title={t('classrooms:empty.allAttached')} />
        ) : (
          <div className="divide-y divide-slate-200 max-h-96 overflow-y-auto pr-1 pb-2">
            {availableItems.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500">{item.level}</div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleAttach(item.id)}
                >
                  {t('common:actions.add')}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !deleting && setIsDeleteOpen(false)}
        title={t('classrooms:actions.deleteClass')}
        closeAriaLabel={t('common:actions.closeDialog')}
        maxWidthClass="max-w-sm"
        responsiveBottomSheet
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={deleting}
              onClick={() => setIsDeleteOpen(false)}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleting}
              onClick={handleDeleteClassroom}
            >
              {deleting
                ? t('common:actions.saving')
                : t('classrooms:actions.deleteClass')}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-700 leading-relaxed">
          {t('classrooms:messages.confirmDelete')}
        </p>
      </Modal>
    </main>
  );
}
