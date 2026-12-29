import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusIcon, ArrowRightOnRectangleIcon, Bars3Icon, UserGroupIcon } from '@heroicons/react/24/outline';
import { useTranslation } from 'react-i18next';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import Checkbox from '../components/ui/Checkbox';
import Dropdown from '../components/ui/Dropdown';
import { DateTimePicker } from '../components/common';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import {
  fetchClassrooms,
  createClassroom,
  joinClassroomByCode,
} from '../services/classroomApi';
import {
  useFormDraft,
  readFormDraft,
  clearFormDraft,
} from '../hooks/useFormDraft';

const DRAFT_CREATE_KEY = 'jb_draft_classroom:new';
const LEVEL_OPTIONS = ['N5', 'N4', 'N3', 'N2', 'N1'].map((lvl) => ({
  value: lvl,
  label: lvl,
}));

const INITIAL_FORM = {
  name: '',
  description: '',
  level: 'N3',
  require_approval: true,
  invite_max_uses: '',
  invite_expires_at: '',
};

function ClassroomsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-surface p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-40 bg-slate-200 rounded-control" />
            <div className="h-5 w-12 bg-slate-200 rounded-full" />
          </div>
          <div className="h-4 w-full bg-slate-100 rounded-control" />
          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="h-9 bg-slate-100 rounded-control" />
            <div className="h-9 bg-slate-100 rounded-control" />
            <div className="h-9 bg-slate-100 rounded-control" />
          </div>
          <div className="h-9 w-full bg-slate-200 rounded-full mt-1" />
        </div>
      ))}
    </div>
  );
}

export default function ClassroomsPage() {
  const { t } = useTranslation(['classrooms', 'common', 'auth']);
  const { user, isGuest, hasPermission, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const canCreate = Boolean(
    !isGuest &&
      user &&
      (user.role_slug === 'admin' ||
        user.role_slug === 'moderator' ||
        hasPermission('classrooms.create'))
  );

  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(!isGuest);
  const [error, setError] = useState('');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    ...(readFormDraft(DRAFT_CREATE_KEY) || {}),
  }));
  const hasDraft = Boolean(
    form.name.trim() ||
      form.description.trim() ||
      form.invite_max_uses ||
      form.invite_expires_at ||
      form.level !== 'N3' ||
      form.require_approval !== true
  );

  useFormDraft({
    storageKey: DRAFT_CREATE_KEY,
    value: form,
    enabled: isCreateOpen,
    shouldPersist: hasDraft,
  });

  const loadClassrooms = useCallback(async () => {
    if (isGuest || !user) {
      setClassrooms([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fetchClassrooms();
      setClassrooms(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      setError(err.message || t('common:actions.retry'));
    } finally {
      setLoading(false);
    }
  }, [isGuest, user, t]);

  useEffect(() => {
    document.title = `${t('classrooms:title')} — ${t('common:app.name')}`;
  }, [t]);

  useEffect(() => {
    if (isGuest || !user) {
      return undefined;
    }
    let active = true;
    fetchClassrooms()
      .then((data) => {
        if (!active) return;
        setClassrooms(Array.isArray(data) ? data : data?.results || []);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || t('common:actions.retry'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
  return () => {
      active = false;
    };
  }, [isGuest, user, t]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        level: form.level,
        require_approval: form.require_approval,
        invite_enabled: true,
        invite_max_uses: form.invite_max_uses ? Number(form.invite_max_uses) : null,
        invite_expires_at: form.invite_expires_at
          ? new Date(form.invite_expires_at).toISOString()
          : null,
      };
      const created = await createClassroom(payload);
      clearFormDraft(DRAFT_CREATE_KEY);
      setForm(INITIAL_FORM);
      setIsCreateOpen(false);
      showToast(t('classrooms:messages.created'), 'success');
      navigate(`/classrooms/${created.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setSubmitting(true);
    try {
      const res = await joinClassroomByCode(joinCode.trim());
      showToast(res.detail, 'success');
      setJoinCode('');
      setIsJoinOpen(false);
      await loadClassrooms();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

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

  const openMobileMenu = () => {
    window.dispatchEvent(new CustomEvent('jb:open-sidebar'));
  };

  return (
    <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex flex-col gap-3.5 sm:gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={openMobileMenu}
            aria-label={t('common:nav.openMenu')}
            className="lg:hidden w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-700 flex items-center justify-center shrink-0 hover:bg-slate-50 transition-colors duration-150"
          >
            <Bars3Icon className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight truncate">
            {t('classrooms:title')}
          </h1>
        </div>

        {!isGuest && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsJoinOpen(true)}
            >
              <ArrowRightOnRectangleIcon className="w-4 h-4" aria-hidden="true" />
              {t('classrooms:actions.join')}
            </Button>
            {canCreate && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateOpen(true)}
              >
                <PlusIcon className="w-4 h-4" aria-hidden="true" />
                {t('classrooms:actions.create')}
              </Button>
            )}
          </div>
        )}
      </div>

      {isGuest ? (
        <EmptyState
          icon={UserGroupIcon}
          title={t('classrooms:empty.guestTitle')}
          description={t('classrooms:empty.guestDescription')}
          actionLabel={t('auth:login.submit')}
          onAction={() => openAuthModal('login')}
        />
      ) : loading ? (
        <ClassroomsSkeleton />
      ) : error ? (
        <Card className="p-6 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <Button variant="primary" size="sm" onClick={loadClassrooms}>
            {t('common:actions.retry')}
          </Button>
        </Card>
      ) : classrooms.length === 0 ? (
        <EmptyState
          icon={UserGroupIcon}
          title={t('classrooms:empty.title')}
          description={t('classrooms:empty.description')}
          actionLabel={
            canCreate
              ? t('classrooms:actions.create')
              : t('classrooms:actions.join')
          }
          onAction={() =>
            canCreate ? setIsCreateOpen(true) : setIsJoinOpen(true)
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {classrooms.map((cls) => (
            <Card
              key={cls.id}
              className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors duration-150"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-900 line-clamp-1">
                    {cls.name}
                  </h2>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant="default">{cls.level}</Badge>
                    {cls.my_status === 'pending' && (
                      <Badge variant="warning">
                        {t('classrooms:status.pending')}
                      </Badge>
                    )}
                  </div>
                </div>
                {cls.description && (
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {cls.description}
                  </p>
                )}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="bg-slate-50 border border-slate-200 rounded-control px-2.5 py-2">
                    <div className="text-[11px] font-medium text-slate-500">
                      {t('classrooms:stats.students')}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 tabular-nums">
                      {cls.active_members_count ?? 0}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-control px-2.5 py-2">
                    <div className="text-[11px] font-medium text-slate-500">
                      {t('classrooms:stats.courses')}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 tabular-nums">
                      {cls.courses_count ?? 0}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-control px-2.5 py-2">
                    <div className="text-[11px] font-medium text-slate-500">
                      {t('classrooms:stats.videos')}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 tabular-nums">
                      {cls.videos_count ?? 0}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {cls.is_manager && (cls.pending_members_count ?? 0) > 0 ? (
                  <span className="text-xs font-medium text-amber-700 tabular-nums">
                    {cls.pending_members_count} {t('classrooms:stats.pending')}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 truncate">
                    {cls.teacher_username}
                  </span>
                )}
                <Link
                  to={`/classrooms/${cls.id}`}
                  className="inline-flex items-center justify-center h-8 px-3.5 rounded-full text-xs font-medium border border-sky-700 bg-sky-700 text-white hover:bg-sky-800 transition-colors duration-150 shrink-0"
                >
                  {t('classrooms:actions.openClass')}
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Classroom Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={t('classrooms:actions.create')}
        closeAriaLabel={t('common:actions.closeDialog')}
        maxWidthClass="max-w-lg"
        responsiveBottomSheet
        footer={
          <div className="flex items-center justify-between gap-2 w-full">
            <div>
              {hasDraft && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearFormDraft(DRAFT_CREATE_KEY);
                    setForm(INITIAL_FORM);
                  }}
                >
                  {t('common:actions.discardDraft')}
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
              >
                {t('common:actions.cancel')}
              </Button>
              <Button
                type="submit"
                form="create-classroom-form"
                variant="primary"
                size="sm"
                disabled={submitting || !form.name.trim()}
              >
                {submitting
                  ? t('common:actions.saving')
                  : t('classrooms:actions.create')}
              </Button>
            </div>
          </div>
        }
      >
        <form
          id="create-classroom-form"
          onSubmit={handleCreateSubmit}
          className="space-y-3.5"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="cls-name"
              className="block text-xs font-medium text-slate-700"
            >
              {t('classrooms:fields.name')}
            </label>
            <Input
              id="cls-name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={t('classrooms:fields.namePlaceholder')}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">
                {t('classrooms:fields.level')}
              </label>
              <Dropdown
                value={form.level}
                onChange={(val) => setForm((p) => ({ ...p, level: val }))}
                options={LEVEL_OPTIONS}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="cls-max-uses"
                className="block text-xs font-medium text-slate-700"
              >
                {t('classrooms:fields.inviteMaxUses')}
              </label>
              <Input
                id="cls-max-uses"
                type="number"
                min="1"
                value={form.invite_max_uses}
                onChange={(e) =>
                  setForm((p) => ({ ...p, invite_max_uses: e.target.value }))
                }
                placeholder={t('classrooms:fields.inviteMaxUsesPlaceholder')}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cls-expires"
              className="block text-xs font-medium text-slate-700"
            >
              {t('classrooms:fields.inviteExpiresAt')}
            </label>
            <DateTimePicker
              id="cls-expires"
              value={form.invite_expires_at}
              onChange={(val) =>
                setForm((p) => ({ ...p, invite_expires_at: val }))
              }
              labels={datePickerLabels}
              presets={datePickerPresets}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cls-desc"
              className="block text-xs font-medium text-slate-700"
            >
              {t('classrooms:fields.description')}
            </label>
            <Textarea
              id="cls-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder={t('classrooms:fields.descriptionPlaceholder')}
            />
          </div>

          <Checkbox
            checked={Boolean(form.require_approval)}
            onChange={(e) =>
              setForm((p) => ({ ...p, require_approval: e.target.checked }))
            }
            label={t('classrooms:fields.requireApproval')}
          />
        </form>
      </Modal>

      {/* Join Classroom Modal */}
      <Modal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        title={t('classrooms:actions.join')}
        closeAriaLabel={t('common:actions.closeDialog')}
        maxWidthClass="max-w-sm"
        responsiveBottomSheet
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsJoinOpen(false)}
            >
              {t('common:actions.cancel')}
            </Button>
            <Button
              type="submit"
              form="join-classroom-form"
              variant="primary"
              size="sm"
              disabled={submitting || !joinCode.trim()}
            >
              {t('classrooms:actions.join')}
            </Button>
          </div>
        }
      >
        <form id="join-classroom-form" onSubmit={handleJoinSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="join-invite-code"
              className="block text-xs font-medium text-slate-700"
            >
              {t('classrooms:fields.inviteCode')}
            </label>
            <Input
              id="join-invite-code"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder={t('classrooms:fields.inviteCodePlaceholder')}
              required
            />
          </div>
        </form>
      </Modal>
    </main>
  );
}
