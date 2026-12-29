import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/common';
import Card from '../components/ui/Card';
import { useAuth } from '../context/useAuth';
import { joinClassroomByCode } from '../services/classroomApi';

export default function JoinClassroomPage() {
  const { inviteCode } = useParams();
  const { t } = useTranslation(['classrooms', 'common', 'auth']);
  const { isGuest, loading: authLoading, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [targetClassroomId, setTargetClassroomId] = useState(null);
  const [submitting, setSubmitting] = useState(() => Boolean(!isGuest && inviteCode));

  useEffect(() => {
    document.title = `${t('classrooms:actions.join')} — ${t('common:app.name')}`;
  }, [t]);

  useEffect(() => {
    if (authLoading || isGuest || !inviteCode) return undefined;
    let active = true;
    joinClassroomByCode(inviteCode)
      .then((res) => {
        if (!active) return;
        setStatusMsg(res.detail);
        setErrorMsg('');
        setTargetClassroomId(res.classroom?.id || null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err.message);
      })
      .finally(() => {
        if (active) setSubmitting(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isGuest, inviteCode]);

  return (
    <main className="w-full mx-auto px-3 sm:px-5 pt-3 pb-16 flex-1 flex items-center justify-center">
      <Card className="w-full max-w-md p-6 text-center space-y-4">
        <h1 className="text-base sm:text-lg font-semibold text-slate-900">
          {t('classrooms:actions.join')}
        </h1>
        <div className="bg-slate-50 border border-slate-200 rounded-control px-3 py-2 text-sm font-semibold tracking-widest text-slate-900 tabular-nums">
          {String(inviteCode || '').toUpperCase()}
        </div>

        {isGuest ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-600 text-balance">
              {t('classrooms:empty.guestDescription')}
            </p>
            <Button variant="primary" onClick={() => openAuthModal('login')}>
              {t('auth:login.submit')}
            </Button>
          </div>
        ) : submitting ? (
          <p className="text-sm text-slate-600">{t('common:actions.saving')}</p>
        ) : errorMsg ? (
          <div className="space-y-3">
            <p className="text-sm text-red-600">{errorMsg}</p>
            <Link
              to="/classrooms"
              className="inline-flex items-center justify-center h-9 px-4 rounded-full text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              {t('common:actions.back')}
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-700">{statusMsg}</p>
            {targetClassroomId && (
              <Button
                variant="primary"
                onClick={() => navigate(`/classrooms/${targetClassroomId}`)}
              >
                {t('classrooms:actions.openClass')}
              </Button>
            )}
          </div>
        )}
      </Card>
    </main>
  );
}
