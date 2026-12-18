import React from 'react';

/**
 * Pill-shaped segmented switcher shared across study modes and page sub-views.
 * Uses Flat UI contrast (slate-100 track with crisp white active pill, no shadow).
 */
export default function SegmentedTabs({
  tabs = [],
  activeTab,
  onChange,
  ariaLabel,
  className = '',
  gridMobileColsClass = '',
}) {
  const trackLayoutClass = gridMobileColsClass
    ? `grid ${gridMobileColsClass} sm:inline-flex sm:items-center`
    : 'inline-flex items-center max-w-full overflow-x-auto';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`${trackLayoutClass} p-1 rounded-full bg-slate-100 border border-slate-200 gap-0.5 ${className}`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.id)}
            className={`h-8 sm:h-9 px-2.5 sm:px-4 rounded-full text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
              isActive
                ? 'bg-white text-sky-700 font-semibold border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium border border-transparent'
            }`}
          >
            {Icon && (
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
