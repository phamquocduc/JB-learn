import React from 'react';
import { useTranslation } from 'react-i18next';
import Card from './Card';

export default function Skeleton({
  variant = 'flashcard',
  count = 6,
  embedded = false,
}) {
  const { t } = useTranslation('common');

  if (variant === 'admin-overview') {
    return (
      <div
        className="flex flex-col gap-3.5 sm:gap-4"
        aria-busy="true"
        aria-label={t('skeleton.adminOverview')}
      >
        {/* 1. Balanced 4-Column Flat KPI Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card key={idx} className="p-3 sm:p-3.5 flex flex-col gap-1 min-w-0">
              <div className="h-3.5 w-20 rounded-control bg-slate-100 animate-pulse" />
              <div className="h-7 sm:h-8 w-16 rounded-control bg-slate-100 animate-pulse" />
            </Card>
          ))}
        </div>

        {/* 2. Unified System Infrastructure Card */}
        <Card className="overflow-hidden">
          <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="h-[22px] w-20 rounded-badge bg-slate-200/70 animate-pulse" />
              <div className="h-4 w-36 rounded-control bg-slate-200/70 animate-pulse" />
            </div>
            <div className="h-8 w-24 rounded-full bg-slate-200/70 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="p-3.5 sm:p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-24 rounded-control bg-slate-100 animate-pulse" />
                  <div className="h-[22px] w-16 rounded-badge bg-slate-100 animate-pulse" />
                </div>
                <div className="h-5 w-32 rounded-control bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        </Card>

        {/* 3. Two-Column Divided Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden flex flex-col">
              <div className="px-3.5 sm:px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="h-5 w-44 rounded-control bg-slate-100 animate-pulse" />
                <div className="h-8 w-20 rounded-full bg-slate-100 animate-pulse" />
              </div>
              <div className="divide-y divide-slate-200">
                {Array.from({ length: 5 }).map((__, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="h-4 w-40 rounded-control bg-slate-100 animate-pulse" />
                    <div className="h-[22px] w-20 rounded-badge bg-slate-100 animate-pulse" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'admin-list') {
    const innerList = (
      <div aria-busy="true" aria-label={t('skeleton.adminList')}>
        <div className="hidden sm:block overflow-hidden">
          <div className="bg-slate-50 border-b border-slate-200 py-2.5 px-3 sm:px-4 grid grid-cols-5 gap-4">
            <div className="h-4 w-28 bg-slate-200/80 rounded-control animate-pulse" />
            <div className="h-4 w-24 bg-slate-200/80 rounded-control animate-pulse" />
            <div className="h-4 w-20 bg-slate-200/80 rounded-control animate-pulse" />
            <div className="h-4 w-24 bg-slate-200/80 rounded-control animate-pulse" />
            <div className="h-4 w-20 bg-slate-200/80 rounded-control animate-pulse ml-auto" />
          </div>
          <div className="divide-y divide-slate-200">
            {Array.from({ length: count }).map((_, idx) => (
              <div
                key={idx}
                className="py-2.5 px-3 sm:px-4 grid grid-cols-5 items-center gap-4"
              >
                <div className="h-5 w-44 bg-slate-100 rounded-control animate-pulse" />
                <div className="h-[22px] w-24 bg-slate-100 rounded-badge animate-pulse" />
                <div className="h-[22px] w-20 bg-slate-100 rounded-badge animate-pulse" />
                <div className="h-4 w-28 bg-slate-100 rounded-control animate-pulse" />
                <div className="flex items-center justify-end gap-1">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-full animate-pulse" />
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-full animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sm:hidden divide-y divide-slate-200">
          {Array.from({ length: count }).map((_, idx) => (
            <div key={idx} className="p-3 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="h-5 w-36 bg-slate-100 rounded-control animate-pulse" />
                <div className="h-[22px] w-20 bg-slate-100 rounded-badge animate-pulse" />
              </div>
              <div className="h-4 w-48 bg-slate-100 rounded-control animate-pulse" />
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                <div className="h-8 w-16 bg-slate-100 rounded-full animate-pulse" />
                <div className="w-8 h-8 bg-slate-100 rounded-full animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );

    if (embedded) return innerList;
    return <Card className="overflow-hidden">{innerList}</Card>;
  }

  if (variant === 'admin-modules') {
    return (
      <div
        className="flex flex-col gap-3.5 sm:gap-4"
        aria-busy="true"
        aria-label={t('skeleton.adminModules')}
      >
        {[2, 3, 5].map((rowCount, grpIdx) => (
          <Card key={grpIdx} className="overflow-hidden">
            <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="h-5 w-44 bg-slate-200/70 rounded-control animate-pulse" />
              <div className="h-[22px] w-24 bg-slate-200/70 rounded-badge animate-pulse" />
            </div>
            <div className="divide-y divide-slate-200">
              {Array.from({ length: rowCount }).map((__, rowIdx) => (
                <div
                  key={rowIdx}
                  className="px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <div className="h-5 w-40 bg-slate-100 rounded-control animate-pulse" />
                    <div className="h-[22px] w-20 bg-slate-100 rounded-badge animate-pulse" />
                    {grpIdx > 0 && (
                      <div className="h-[22px] w-32 bg-slate-100 rounded-badge animate-pulse" />
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-control animate-pulse" />
                    {grpIdx > 0 && (
                      <div className="h-8 w-24 bg-slate-100 rounded-control animate-pulse" />
                    )}
                    <div className="h-6 w-11 bg-slate-100 rounded-full animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    );
  }

  if (variant === 'admin-appearance') {
    return (
      <Card
        className="w-full overflow-hidden"
        aria-busy="true"
        aria-label={t('skeleton.adminAppearance')}
      >
        <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="h-5 w-44 bg-slate-200/70 rounded-control animate-pulse" />
        </div>

        <div className="divide-y divide-slate-200">
          {/* Season & toggles */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="h-4 w-32 bg-slate-200/70 rounded-control animate-pulse" />
              <div className="h-10 w-full max-w-md bg-slate-100 border border-slate-200 rounded-full animate-pulse" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="h-12 rounded-control bg-slate-50 border border-slate-200 animate-pulse" />
              <div className="h-12 rounded-control bg-slate-50 border border-slate-200 animate-pulse" />
            </div>
          </div>

          {/* Curated pairs */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="h-4 w-36 bg-slate-200/70 rounded-control animate-pulse" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-11 rounded-control bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          </div>

          {/* Primary & Background rows */}
          {Array.from({ length: 2 }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
            >
              <div className="h-4 w-28 bg-slate-200/70 rounded-control animate-pulse" />
              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: 6 }).map((__, idx) => (
                  <div
                    key={idx}
                    className="w-8 h-8 rounded-full bg-slate-100 animate-pulse"
                  />
                ))}
                <div className="w-24 h-8 rounded-control bg-slate-100 animate-pulse" />
              </div>
            </div>
          ))}

          {/* Contrast status */}
          <div className="p-3.5 sm:p-4 flex items-center gap-3">
            <div className="h-[22px] w-44 rounded-full bg-slate-100 animate-pulse" />
            <div className="h-4 w-24 rounded-control bg-slate-100 animate-pulse" />
          </div>

          {/* Live Preview */}
          <div className="p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="h-4 w-36 bg-slate-200/70 rounded-control animate-pulse" />
            <div className="p-3.5 sm:p-4 rounded-surface bg-slate-50 border border-slate-200 flex flex-col gap-3.5">
              <div className="h-[112px] rounded-surface bg-slate-200/50 animate-pulse" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="h-9 w-44 bg-slate-200/70 rounded-full animate-pulse" />
                <div className="flex items-center gap-2">
                  <div className="h-8 w-20 bg-slate-200/70 rounded-full animate-pulse" />
                  <div className="h-8 w-20 bg-slate-200/70 rounded-full animate-pulse" />
                </div>
              </div>
              <div className="p-3 sm:p-3.5 bg-white border border-slate-200 rounded-surface flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className="h-[22px] w-10 rounded-full bg-slate-200/70 animate-pulse" />
                    <div className="h-[22px] w-14 rounded-full bg-slate-200/70 animate-pulse" />
                    <div className="h-[22px] w-16 rounded-full bg-slate-200/70 animate-pulse" />
                  </div>
                  <div className="h-4 w-12 bg-slate-200/70 rounded-control animate-pulse" />
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 animate-pulse" />
              </div>
            </div>
          </div>
        </div>

        <div className="px-3.5 sm:px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
          <div className="w-full sm:w-36 h-8 bg-slate-100 rounded-full animate-pulse" />
          <div className="w-full sm:w-28 h-8 bg-slate-100 rounded-full animate-pulse" />
        </div>
      </Card>
    );
  }

  if (variant === 'admin') {
    return (
      <div
        className="flex flex-col gap-3.5 sm:gap-4"
        aria-busy="true"
        aria-label={t('skeleton.adminPage')}
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-6 w-40 bg-slate-200/70 rounded-control animate-pulse" />
              <div className="h-[22px] w-24 bg-slate-200/70 rounded-badge animate-pulse" />
            </div>
            <div className="lg:hidden w-9 h-9 rounded-control bg-white border border-slate-200 animate-pulse shrink-0" />
          </div>

          <div className="bg-slate-100 border border-slate-200 p-1 rounded-full flex items-center gap-0.5 overflow-hidden">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-8 sm:h-9 w-24 rounded-full bg-white/80 animate-pulse shrink-0"
              />
            ))}
          </div>
        </div>

        <Skeleton variant="admin-overview" />
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className="flex flex-col gap-3"
        aria-busy="true"
        aria-label={t('skeleton.table')}
      >
        <Card className="p-2 sm:p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="sm:hidden flex-1 h-8 bg-slate-100 rounded-control animate-pulse" />
            <div className="hidden sm:inline-flex items-center gap-0.5 bg-slate-100 border border-slate-200 p-0.5 rounded-control">
              <div className="h-7 w-16 bg-slate-200 rounded-control animate-pulse" />
              <div className="h-7 w-36 bg-slate-100 rounded-control animate-pulse" />
              <div className="h-7 w-32 bg-slate-100 rounded-control animate-pulse" />
              <div className="h-7 w-32 bg-slate-100 rounded-control animate-pulse" />
            </div>
            <div className="h-8 w-[74px] sm:w-44 bg-slate-100 rounded-control animate-pulse shrink-0" />
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="hidden sm:block overflow-x-auto">
            <div className="bg-slate-50 border-b border-slate-200 py-2.5 px-3 sm:px-4 grid grid-cols-7 gap-4">
              <div className="h-4 w-10 bg-slate-200/80 rounded-control animate-pulse" />
              <div className="h-4 w-24 bg-slate-200/80 rounded-control animate-pulse" />
              <div className="h-4 w-20 bg-slate-200/80 rounded-control animate-pulse" />
              <div className="h-4 w-28 bg-slate-200/80 rounded-control animate-pulse" />
              <div className="h-4 w-24 bg-slate-200/80 rounded-control animate-pulse" />
              <div className="h-4 w-20 bg-slate-200/80 rounded-control animate-pulse mx-auto" />
              <div className="h-4 w-20 bg-slate-200/80 rounded-control animate-pulse ml-auto" />
            </div>
            <div className="divide-y divide-slate-200">
              {Array.from({ length: count }).map((_, idx) => (
                <div
                  key={idx}
                  className="py-2.5 px-3 sm:px-4 grid grid-cols-7 items-center gap-4"
                >
                  <div className="h-[22px] w-14 bg-slate-100 rounded-full animate-pulse" />
                  <div className="h-5 w-28 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-5 w-24 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-5 w-40 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-5 w-24 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-[22px] w-20 bg-slate-100 rounded-full animate-pulse mx-auto" />
                  <div className="flex items-center justify-end gap-1.5">
                    <div className="h-8 w-8 sm:h-9 sm:w-9 bg-slate-100 rounded-control animate-pulse" />
                    <div className="h-8 w-16 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:hidden divide-y divide-slate-200">
            {Array.from({ length: count }).map((_, idx) => (
              <div key={idx} className="p-3 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-1.5">
                    <div className="h-5 w-36 bg-slate-100 rounded-control animate-pulse" />
                    <div className="h-3.5 w-24 bg-slate-100 rounded-control animate-pulse" />
                    <div className="h-4 w-48 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                  <div className="h-[22px] w-20 bg-slate-100 rounded-full animate-pulse shrink-0" />
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                  <div className="h-[22px] w-14 bg-slate-100 rounded-full animate-pulse" />
                  <div className="flex items-center gap-1.5">
                    <div className="h-8 w-8 bg-slate-100 rounded-control animate-pulse" />
                    <div className="h-8 w-16 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (variant === 'shadowing') {
    return (
      <div
        className="flex flex-col gap-3.5 sm:gap-4"
        aria-busy="true"
        aria-label={t('skeleton.shadowingLibrary')}
      >
        {/* 1. Page Header Row Skeleton */}
        <div className="flex items-center justify-between gap-3">
          <div className="h-6 sm:h-7 w-44 bg-slate-200/70 rounded-control animate-pulse" />
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-8 sm:h-9 w-24 sm:w-40 bg-slate-200 rounded-full animate-pulse" />
            <div className="lg:hidden w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-control animate-pulse" />
          </div>
        </div>

        {/* 2. Compact Resume Hero + Unified KPI Panel Skeleton */}
        <div className="rounded-surface bg-[var(--color-hero-cream)]/60 border border-slate-200/50 px-4 py-4 sm:px-6 sm:py-5 md:min-h-[188px] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="flex flex-col gap-2.5 min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="h-7 w-36 bg-white/80 rounded-full animate-pulse" />
              <div className="h-[22px] w-10 bg-white/80 rounded-full animate-pulse" />
              <div className="h-[22px] w-16 bg-white/80 rounded-full animate-pulse" />
            </div>
            <div className="flex flex-col gap-1 max-w-2xl">
              <div className="h-6 w-3/4 bg-white/80 rounded-control animate-pulse" />
              <div className="h-4 w-1/2 bg-white/70 rounded-control animate-pulse" />
            </div>
            <div className="h-8 sm:h-9 w-44 rounded-full bg-slate-200 animate-pulse" />
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-0 self-start lg:self-auto shrink-0">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className={`flex flex-col gap-1 min-w-0 ${
                  idx === 0
                    ? 'sm:pr-6'
                    : idx === 1
                      ? 'sm:px-6 sm:border-l sm:border-slate-300/60'
                      : 'sm:pl-6 sm:border-l sm:border-slate-300/60'
                }`}
              >
                <div className="h-5 sm:h-6 w-10 bg-white/80 rounded-control animate-pulse" />
                <div className="h-3.5 w-14 bg-white/70 rounded-control animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        {/* 3. Single-Row Compact Filter Card Skeleton */}
        <Card className="p-2.5 sm:p-3 border-slate-200/60 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-1.5 flex-1 min-w-0">
              <div className="h-3.5 w-12 bg-slate-100 rounded-control animate-pulse shrink-0" />
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-8 w-20 rounded-full bg-slate-100 animate-pulse shrink-0"
                />
              ))}
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <div className="hidden sm:block h-9 w-[124px] rounded-full bg-slate-100 animate-pulse" />
              <div className="flex-1 sm:flex-none sm:w-52 md:w-56 h-9 rounded-control bg-slate-100 animate-pulse" />
              <div className="sm:hidden w-20 h-9 rounded-full bg-slate-100 animate-pulse shrink-0" />
            </div>
          </div>
        </Card>

        {/* 4. Responsive Video Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {Array.from({ length: count }).map((_, idx) => (
            <Card key={idx} className="overflow-hidden flex flex-col border-slate-200/60 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
              <div className="aspect-video w-full bg-slate-100 animate-pulse" />
              <div className="p-3.5 sm:p-4 flex flex-col gap-2.5">
                <div className="flex items-center gap-1.5">
                  <div className="h-[22px] w-10 bg-slate-100 rounded-full animate-pulse" />
                  <div className="h-[22px] w-16 bg-slate-100 rounded-full animate-pulse" />
                </div>
                <div className="h-5 w-full bg-slate-100 rounded-control animate-pulse" />
                <div className="flex items-center justify-between pt-1">
                  <div className="h-3.5 w-20 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-3.5 w-16 bg-slate-100 rounded-control animate-pulse" />
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full animate-pulse" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'shadowing-workspace') {
    return (
      <div
        className="flex-1 flex flex-col gap-3 min-w-0"
        aria-busy="true"
        aria-label={t('skeleton.shadowingWorkspace')}
      >
        {/* Workspace Top Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-control bg-white border border-slate-200 animate-pulse shrink-0" />
              <div className="h-5 flex-1 max-w-48 sm:max-w-64 bg-slate-200/70 rounded-control animate-pulse" />
              <div className="h-5 w-10 bg-slate-200/70 rounded-full animate-pulse shrink-0" />
            </div>
            <div className="lg:hidden w-9 h-9 rounded-control bg-white border border-slate-200 animate-pulse shrink-0" />
          </div>
          <div className="grid grid-cols-4 sm:flex sm:items-center gap-0.5 bg-slate-100 border border-slate-200 p-1 rounded-full shrink-0">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-8 sm:h-9 sm:w-24 rounded-full bg-white/80 animate-pulse"
              />
            ))}
          </div>
        </div>

        {/* 2-Column Stage & Transcript Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-start min-w-0">
          {/* Left Stage */}
          <div className="lg:col-span-8 min-w-0 flex flex-col gap-3">
            <Card className="overflow-hidden bg-slate-900 aspect-video flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-slate-800 animate-pulse" />
            </Card>
            {/* Dark Subtitle Box */}
            <div className="min-h-[76px] sm:min-h-[88px] bg-slate-800 rounded-surface px-4 sm:px-5 py-3.5 sm:py-4 text-center flex flex-col items-center justify-center gap-2">
              <div className="h-5 sm:h-6 w-3/4 bg-slate-700 rounded-control animate-pulse" />
              <div className="h-4 w-1/2 bg-slate-700 rounded-control animate-pulse" />
            </div>
            {/* Control Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-2.5 p-2.5 bg-white border border-slate-200 rounded-surface">
              <div className="grid grid-cols-3 sm:flex items-center gap-1.5">
                <div className="min-h-8 sm:w-20 bg-slate-100 rounded-control animate-pulse" />
                <div className="min-h-8 sm:w-20 bg-slate-100 rounded-control animate-pulse" />
                <div className="min-h-8 sm:w-20 bg-slate-100 rounded-control animate-pulse" />
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-1.5">
                <div className="h-8 w-28 bg-slate-100 rounded-control animate-pulse" />
                <div className="flex items-center gap-1.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-control animate-pulse" />
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-control animate-pulse" />
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-100 rounded-control animate-pulse" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Synchronized Transcript Panel */}
          <div className="lg:col-span-4 w-full min-w-0 flex flex-col gap-3">
            <Card className="flex flex-col max-h-[320px] sm:max-h-[420px] lg:min-h-[500px] overflow-hidden">
              <div className="flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 border-b border-slate-200 shrink-0">
                <div className="h-5 w-24 bg-slate-100 rounded-control animate-pulse" />
                <div className="flex items-center gap-1">
                  <div className="h-8 w-8 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-8 w-8 bg-slate-100 rounded-control animate-pulse" />
                  <div className="h-8 w-8 bg-slate-100 rounded-control animate-pulse" />
                </div>
              </div>
              <div className="p-2.5 sm:p-3 flex flex-col gap-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-surface border border-slate-200 flex flex-col gap-1.5"
                  >
                    <div className="h-4 w-full bg-slate-100 rounded-control animate-pulse" />
                    <div className="h-3.5 w-2/3 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'courses') {
    return (
      <div
        className="flex flex-col gap-5"
        aria-busy="true"
        aria-label={t('skeleton.courses')}
      >
        {/* 1. Header Bar Skeleton */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="h-6 w-40 bg-slate-200/70 rounded-control animate-pulse" />
          <div className="flex items-center gap-2 shrink-0">
            <div className="h-8 w-24 bg-slate-100 rounded-full animate-pulse" />
            <div className="h-8 w-24 bg-slate-200 rounded-full animate-pulse" />
          </div>
        </div>

        {/* 2. Illustrated Hero Banner Skeleton */}
        <div className="rounded-surface bg-slate-50 p-5 sm:p-6 md:min-h-[296px] xl:min-h-[320px] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="h-7 w-28 bg-slate-200/70 rounded-full animate-pulse" />
            <div className="h-7 w-28 bg-white rounded-full animate-pulse" />
          </div>
          <div className="flex flex-col gap-1.5 max-w-lg">
            <div className="h-8 w-56 bg-slate-200/70 rounded-control animate-pulse" />
            <div className="h-7 w-44 bg-slate-200/70 rounded-control animate-pulse" />
            <div className="h-4 w-60 max-w-full bg-slate-100 rounded-control animate-pulse" />
          </div>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
            <div className="h-10 w-44 bg-slate-200 rounded-full animate-pulse" />
            <div className="grid grid-cols-3 gap-4 sm:gap-7 self-start lg:self-auto">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-slate-100 animate-pulse shrink-0" />
                  <div className="flex flex-col gap-1">
                    <div className="h-5 w-10 bg-slate-200/70 rounded-control animate-pulse" />
                    <div className="h-3 w-16 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Horizontal Milestone Journey Skeleton */}
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <div className="h-5 w-44 bg-slate-200/70 rounded-control animate-pulse" />
            <div className="h-3.5 w-64 max-w-full bg-slate-100 rounded-control animate-pulse" />
          </div>
          <div className="hidden sm:grid grid-cols-6 gap-2 pt-1">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-slate-200/70 animate-pulse" />
                <div className="h-4 w-12 bg-slate-100 rounded-control animate-pulse" />
                <div className="h-3 w-14 bg-slate-100 rounded-control animate-pulse" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:hidden">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 rounded-surface border border-slate-200 bg-white animate-pulse"
              />
            ))}
          </div>
        </div>

        {/* 4. Focused Level 3-Column Curriculum Card Skeleton */}
        <Card className="p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-control bg-slate-200 animate-pulse shrink-0" />
              <div className="flex flex-col gap-1">
                <div className="h-5 w-36 bg-slate-200/70 rounded-control animate-pulse" />
                <div className="h-3.5 w-64 max-w-full bg-slate-100 rounded-control animate-pulse" />
              </div>
            </div>
            <div className="h-8 w-20 bg-slate-100 rounded-full animate-pulse shrink-0" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-surface border border-slate-200 bg-slate-50 overflow-hidden flex flex-col"
              >
                <div className="px-4 py-3.5 bg-slate-50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-control bg-white animate-pulse shrink-0" />
                  <div className="flex flex-col gap-1 flex-1">
                    <div className="h-4 w-24 bg-slate-200/70 rounded-control animate-pulse" />
                    <div className="h-3 w-36 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                </div>
                <div className="px-1 pb-1 flex flex-col gap-2 flex-1">
                  <div className="bg-white border border-slate-200 rounded-control p-3 flex flex-col gap-2.5 flex-1 justify-between">
                    <div className="flex flex-col gap-1.5">
                      <div className="h-4 w-44 bg-slate-200/70 rounded-control animate-pulse" />
                      <div className="h-3 w-32 bg-slate-100 rounded-control animate-pulse" />
                    </div>
                    <div className="pt-2.5 border-t border-slate-100 flex justify-end">
                      <div className="h-4 w-16 bg-slate-100 rounded-control animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* 5. Bottom Encouragement Banner Skeleton */}
        <div className="rounded-surface bg-slate-50 px-4 py-3 sm:px-6 sm:py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-10 h-10 rounded-full bg-white animate-pulse shrink-0" />
            <div className="flex flex-col gap-1.5 flex-1">
              <div className="h-4 w-56 max-w-full bg-slate-200/70 rounded-control animate-pulse" />
              <div className="h-3.5 w-72 max-w-full bg-slate-100 rounded-control animate-pulse" />
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="h-8 w-28 bg-white rounded-full animate-pulse" />
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-control bg-slate-100 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'practice') {
    return (
      <div
        className="max-w-3xl mx-auto w-full flex-1 flex flex-col justify-between gap-3.5 sm:gap-4"
        aria-busy="true"
        aria-label={t('skeleton.practice')}
      >
        <div className="flex-1 sm:flex-none flex flex-col gap-3 w-full">
          <div className="w-full flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-3.5 w-28 bg-slate-200/70 rounded-control animate-pulse" />
              <div className="h-3.5 w-20 bg-slate-200/70 rounded-control animate-pulse" />
            </div>
            <div className="w-full h-1.5 bg-slate-200 rounded-full animate-pulse" />
          </div>

          <Card className="flex-1 min-h-[524px] sm:flex-none sm:min-h-0 sm:max-h-[calc(100dvh-250px)] overflow-hidden p-0 flex flex-col">
            <div className="px-4 py-2.5 sm:px-5 sm:py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 shrink-0">
              <div className="h-[22px] w-14 bg-white rounded-full animate-pulse" />
              <div className="h-[22px] w-10 bg-slate-200/70 rounded-full animate-pulse" />
              <div className="h-[22px] w-16 bg-slate-100 rounded-full animate-pulse" />
              <div className="h-[22px] w-20 bg-slate-100 rounded-full animate-pulse" />
            </div>

            <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5 sm:gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-surface p-3.5 sm:p-4 flex flex-col items-center gap-2 sm:gap-3 shrink-0">
                <div className="h-4 w-44 bg-slate-200/70 rounded-control animate-pulse" />
                <div className="h-9 w-56 bg-slate-200/70 rounded-control animate-pulse" />
                <div className="h-10 w-48 bg-slate-200/70 rounded-control animate-pulse" />
              </div>

              <div className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-full min-h-12 px-4 py-3 rounded-control border border-slate-200 bg-white flex items-center gap-3"
                  >
                    <div className="w-7 h-7 rounded-control bg-slate-100 animate-pulse shrink-0" />
                    <div className="h-4 w-2/3 bg-slate-100 rounded-control animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2 sm:gap-3">
          <div className="h-9 sm:h-10 sm:w-12 bg-white border border-slate-300 rounded-full animate-pulse" />
          <div className="h-9 sm:h-10 sm:w-12 bg-slate-200 rounded-full animate-pulse" />
        </div>
      </div>
    );
  }

  // Default: 'flashcard' variant — matches FlashcardView 100%
  return (
    <div
      className="max-w-[840px] mx-auto w-full flex-1 flex flex-col justify-between gap-3.5 sm:gap-4"
      aria-busy="true"
      aria-label={t('skeleton.flashcard')}
    >
      <div className="flex-1 sm:flex-none flex flex-col gap-3 w-full">
        <div className="w-full flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-28 bg-slate-200/70 rounded-control animate-pulse" />
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="h-5 w-9 bg-slate-200 rounded-full animate-pulse" />
                <div className="h-3.5 w-12 bg-slate-200/70 rounded-control animate-pulse" />
              </div>
              <div className="h-3.5 w-20 bg-slate-200/70 rounded-control animate-pulse" />
            </div>
          </div>
          <div className="w-full h-1.5 bg-slate-200 rounded-full animate-pulse" />
        </div>

        <div className="flex-1 sm:flex-none flex flex-col w-full">
          <Card className="w-full flex-1 min-h-[524px] sm:flex-none sm:min-h-0 sm:h-[484px] overflow-hidden p-0 flex flex-col justify-between">
            <div className="px-4 py-2.5 sm:px-5 sm:py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-end gap-2 shrink-0">
              <div className="w-8 h-8 rounded-full bg-white border border-slate-200 animate-pulse" />
            </div>

            <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center p-5 sm:p-8 gap-3.5">
              <div className="h-12 w-52 bg-slate-100 rounded-control animate-pulse" />
              <div className="h-4 w-48 bg-slate-100 rounded-control animate-pulse" />
            </div>
          </Card>
          <div className="mx-4 h-2 rounded-b-surface border border-t-0 border-slate-200 bg-slate-50/70" />
        </div>
      </div>

      <div className="grid grid-cols-4 sm:flex sm:items-center sm:justify-between w-full gap-2 sm:gap-3">
        <div className="h-9 sm:h-10 sm:w-12 bg-white border border-slate-300 rounded-full animate-pulse" />
        <div className="col-span-2 grid grid-cols-2 sm:flex sm:items-center gap-2">
          <div className="h-9 sm:h-10 sm:w-12 bg-slate-200 rounded-full animate-pulse" />
          <div className="h-9 sm:h-10 sm:w-12 bg-white border border-slate-300 rounded-full animate-pulse" />
        </div>
        <div className="h-9 sm:h-10 sm:w-12 bg-white border border-slate-300 rounded-full animate-pulse" />
      </div>
    </div>
  );
}
