import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowPathIcon,
  CheckIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { Button } from '../common';
import SegmentedTabs from '../ui/SegmentedTabs';
import SeasonalHeroEffect from '../ui/SeasonalHeroEffect';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import heroFujiSakuraImg from '../../assets/courses/hero-fuji-sakura.jpg';
import { useSystemConfig } from '../../context/useSystemConfig';
import { useToast } from '../../context/useToast';
import {
  fetchAdminAppearance,
  updateAdminAppearance,
} from '../../services/adminApi';
import {
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_BACKGROUND_COLOR,
  PRESET_PRIMARY_COLORS,
  PRESET_BACKGROUND_COLORS,
  THEME_PAIR_PRESETS,
  derivePrimaryPalette,
  deriveNeutralPalette,
  ensureAccessibleTextColor,
  normalizeHexColor,
  validateThemePair,
  suggestAccessiblePrimary,
  suggestAccessibleBackground,
} from '../../utils/themeColor';
import {
  SEASON_THEME_IDS,
  SEASONAL_THEMES,
  resolveEffectiveSeason,
  loadSeasonalHeroImage,
} from '../../utils/seasonalThemes';

function ToggleSwitch({ id, checked, onChange, label }) {
  return (
    <label
      htmlFor={id}
      className="flex items-center justify-between gap-3 cursor-pointer select-none"
    >
      <span className="text-sm font-medium text-slate-900">{label}</span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 ${
          checked
            ? 'bg-primary border-primary'
            : 'bg-slate-200 border-slate-300'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </label>
  );
}

export default function AdminAppearanceTab() {
  const { t, i18n } = useTranslation(['admin', 'study', 'common']);
  const {
    primaryColor,
    backgroundColor,
    seasonTheme,
    autoSeasonEnabled,
    seasonalEffectsEnabled,
    updateAppearanceSnapshot,
  } = useSystemConfig();
  const { showToast } = useToast();

  const [saved, setSaved] = useState(() => ({
    primaryColor: normalizeHexColor(primaryColor) || DEFAULT_PRIMARY_COLOR,
    backgroundColor:
      normalizeHexColor(backgroundColor) || DEFAULT_BACKGROUND_COLOR,
    seasonTheme: SEASON_THEME_IDS.includes(seasonTheme)
      ? seasonTheme
      : 'default',
    autoSeasonEnabled: Boolean(autoSeasonEnabled),
    seasonalEffectsEnabled: Boolean(seasonalEffectsEnabled),
  }));

  const [primaryInput, setPrimaryInput] = useState(saved.primaryColor);
  const [bgInput, setBgInput] = useState(saved.backgroundColor);
  const [draftSeason, setDraftSeason] = useState(saved.seasonTheme);
  const [draftAutoSeason, setDraftAutoSeason] = useState(saved.autoSeasonEnabled);
  const [draftEffects, setDraftEffects] = useState(saved.seasonalEffectsEnabled);
  const [previewHeroImg, setPreviewHeroImg] = useState(heroFujiSakuraImg);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;
    fetchAdminAppearance()
      .then((res) => {
        if (ignore) return;
        const next = {
          primaryColor:
            normalizeHexColor(res?.primary_color) || DEFAULT_PRIMARY_COLOR,
          backgroundColor:
            normalizeHexColor(res?.background_color) ||
            DEFAULT_BACKGROUND_COLOR,
          seasonTheme: SEASON_THEME_IDS.includes(res?.season_theme)
            ? res.season_theme
            : 'default',
          autoSeasonEnabled: Boolean(res?.auto_season_enabled),
          seasonalEffectsEnabled: Boolean(res?.seasonal_effects_enabled),
        };
        setSaved(next);
        setPrimaryInput(next.primaryColor);
        setBgInput(next.backgroundColor);
        setDraftSeason(next.seasonTheme);
        setDraftAutoSeason(next.autoSeasonEnabled);
        setDraftEffects(next.seasonalEffectsEnabled);
        setLoadError('');
        updateAppearanceSnapshot(res);
      })
      .catch((err) => {
        if (!ignore) {
          setLoadError(err.message || t('admin:appearance.loadError'));
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadTick, i18n.language, t, updateAppearanceSnapshot]);

  const effectivePreviewSeason = useMemo(
    () =>
      draftSeason === 'default' && !draftAutoSeason
        ? 'default'
        : resolveEffectiveSeason(draftSeason, draftAutoSeason),
    [draftSeason, draftAutoSeason]
  );

  const activeSeasonConfig =
    SEASONAL_THEMES[effectivePreviewSeason] || SEASONAL_THEMES.default;

  useEffect(() => {
    let ignore = false;
    loadSeasonalHeroImage(effectivePreviewSeason)
      .then((src) => {
        if (!ignore && src) setPreviewHeroImg(src);
      })
      .catch(() => {
        if (!ignore) setPreviewHeroImg(heroFujiSakuraImg);
      });
    return () => {
      ignore = true;
    };
  }, [effectivePreviewSeason]);

  const normalizedPrimary = normalizeHexColor(primaryInput);
  const normalizedBg = normalizeHexColor(bgInput);
  const previewPrimary = normalizedPrimary || saved.primaryColor;
  const previewBg = normalizedBg || saved.backgroundColor;

  const pairCheck = useMemo(
    () =>
      validateThemePair(
        normalizedPrimary || primaryInput,
        normalizedBg || bgInput
      ),
    [normalizedPrimary, normalizedBg, primaryInput, bgInput]
  );

  const isDirty =
    previewPrimary !== saved.primaryColor ||
    previewBg !== saved.backgroundColor ||
    draftSeason !== saved.seasonTheme ||
    draftAutoSeason !== saved.autoSeasonEnabled ||
    draftEffects !== saved.seasonalEffectsEnabled;

  const isDefaultDraft =
    previewPrimary === DEFAULT_PRIMARY_COLOR &&
    previewBg === DEFAULT_BACKGROUND_COLOR &&
    draftSeason === 'default' &&
    !draftAutoSeason &&
    !draftEffects;

  const previewPrimaryPalette = useMemo(
    () => derivePrimaryPalette(previewPrimary),
    [previewPrimary]
  );

  const previewNeutralPalette = useMemo(
    () => deriveNeutralPalette(previewBg),
    [previewBg]
  );

  const contrastTextColor = useMemo(
    () => ensureAccessibleTextColor(previewPrimary),
    [previewPrimary]
  );

  const previewCssVars = useMemo(() => {
    const vars = {
      '--color-sky-50': previewPrimaryPalette[50],
      '--color-sky-100': previewPrimaryPalette[100],
      '--color-sky-200': previewPrimaryPalette[200],
      '--color-sky-300': previewPrimaryPalette[300],
      '--color-sky-400': previewPrimaryPalette[400],
      '--color-sky-500': previewPrimaryPalette[500],
      '--color-sky-600': previewPrimaryPalette[600],
      '--color-sky-700': previewPrimaryPalette[700],
      '--color-sky-800': previewPrimaryPalette[800],
      '--color-sky-900': previewPrimaryPalette[900],
      '--color-sky-950': previewPrimaryPalette[950],
      '--color-primary': previewPrimaryPalette[700],
      '--color-primary-hover': previewPrimaryPalette[800],
      '--color-primary-active': previewPrimaryPalette[900],
      '--color-primary-soft': previewPrimaryPalette[50],
      '--color-primary-subtle': previewPrimaryPalette[100],
      '--color-primary-border': previewPrimaryPalette[200],
      '--color-primary-contrast': contrastTextColor,
      '--color-primary-fg': contrastTextColor,
      '--color-hero-cream': activeSeasonConfig.heroCream,
      '--color-cheer-bg': activeSeasonConfig.cheerBg,
    };
    Object.entries(previewNeutralPalette).forEach(([shade, value]) => {
      vars[`--color-slate-${shade}`] = value;
    });
    return vars;
  }, [
    previewPrimaryPalette,
    previewNeutralPalette,
    contrastTextColor,
    activeSeasonConfig,
  ]);

  const handleRetryLoad = () => {
    setLoading(true);
    setLoadError('');
    setReloadTick((prev) => prev + 1);
  };

  const handleHexInput = (setter) => (e) => {
    const raw = e.target.value.toUpperCase().replace(/[^#0-9A-F]/g, '');
    if (!raw) {
      setter('#');
      return;
    }
    setter(raw.startsWith('#') ? raw.slice(0, 7) : `#${raw.slice(0, 6)}`);
  };

  const handleSelectSeason = (nextSeason) => {
    setDraftSeason(nextSeason);
    if (nextSeason === 'default') {
      setPrimaryInput(DEFAULT_PRIMARY_COLOR);
      setBgInput(DEFAULT_BACKGROUND_COLOR);
      setDraftAutoSeason(false);
      setDraftEffects(false);
      return;
    }
    const preset = SEASONAL_THEMES[nextSeason];
    if (preset) {
      setPrimaryInput(preset.primaryColor);
      setBgInput(preset.backgroundColor);
    }
  };

  const handleToggleAutoSeason = (checked) => {
    setDraftAutoSeason(checked);
    if (checked) {
      const seasonalKey = resolveEffectiveSeason(draftSeason, true);
      const preset = SEASONAL_THEMES[seasonalKey];
      if (preset) {
        setPrimaryInput(preset.primaryColor);
        setBgInput(preset.backgroundColor);
      }
    }
  };

  const handleSelectPair = (pair) => {
    setPrimaryInput(pair.primary);
    setBgInput(pair.background);
  };

  const handleAutoFix = () => {
    const fixedBg = suggestAccessibleBackground(
      normalizedBg || DEFAULT_BACKGROUND_COLOR
    );
    const fixedPrimary = suggestAccessiblePrimary(
      normalizedPrimary || DEFAULT_PRIMARY_COLOR,
      fixedBg
    );
    setBgInput(fixedBg);
    setPrimaryInput(fixedPrimary);
  };

  const handleSave = async () => {
    if (!pairCheck.valid || !isDirty || saving) return;
    setSaving(true);
    try {
      const res = await updateAdminAppearance({
        primary_color: previewPrimary,
        background_color: previewBg,
        season_theme: draftSeason,
        auto_season_enabled: draftAutoSeason,
        seasonal_effects_enabled: draftEffects,
      });
      const next = {
        primaryColor: normalizeHexColor(res?.primary_color) || previewPrimary,
        backgroundColor: normalizeHexColor(res?.background_color) || previewBg,
        seasonTheme: SEASON_THEME_IDS.includes(res?.season_theme)
          ? res.season_theme
          : draftSeason,
        autoSeasonEnabled: Boolean(res?.auto_season_enabled),
        seasonalEffectsEnabled: Boolean(res?.seasonal_effects_enabled),
      };
      setSaved(next);
      setPrimaryInput(next.primaryColor);
      setBgInput(next.backgroundColor);
      setDraftSeason(next.seasonTheme);
      setDraftAutoSeason(next.autoSeasonEnabled);
      setDraftEffects(next.seasonalEffectsEnabled);
      updateAppearanceSnapshot(res);
      showToast(t('admin:appearance.savedToast'), 'success');
    } catch (err) {
      showToast(err.message || t('admin:appearance.saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefault = () => {
    setPrimaryInput(DEFAULT_PRIMARY_COLOR);
    setBgInput(DEFAULT_BACKGROUND_COLOR);
    setDraftSeason('default');
    setDraftAutoSeason(false);
    setDraftEffects(false);
  };

  if (loading) {
    return <Skeleton variant="admin-appearance" />;
  }

  if (loadError) {
    return (
      <EmptyState
        icon={ExclamationCircleIcon}
        title={t('admin:appearance.loadErrorTitle')}
        description={loadError}
        actionLabel={t('common:actions.retry')}
        onAction={handleRetryLoad}
      />
    );
  }

  return (
    <Card className="w-full overflow-hidden">
      {/* Header */}
      <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
        <h2 className="text-sm sm:text-base font-semibold text-slate-900">
          {t('admin:appearance.cardTitle')}
        </h2>
        {isDirty && (
          <Badge variant="due" dot>
            {t('admin:appearance.unsavedBadge')}
          </Badge>
        )}
      </div>

      <div className="divide-y divide-slate-200">
        {/* Row 1: Seasonal Theme Switcher & Toggles */}
        <div className="p-3.5 sm:p-4 flex flex-col gap-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-900">
              {t('admin:appearance.seasonsLabel')}
            </span>
            <SegmentedTabs
              ariaLabel={t('admin:appearance.seasonsLabel')}
              activeTab={draftSeason}
              onChange={handleSelectSeason}
              tabs={SEASON_THEME_IDS.map((id) => ({
                id,
                label: t(`admin:appearance.seasons.${id}`),
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-control bg-slate-50 border border-slate-200">
              <ToggleSwitch
                id="appearance-auto-season"
                checked={draftAutoSeason}
                onChange={handleToggleAutoSeason}
                label={t('admin:appearance.autoSeasonLabel')}
              />
            </div>
            <div className="p-3 rounded-control bg-slate-50 border border-slate-200">
              <ToggleSwitch
                id="appearance-seasonal-effects"
                checked={draftEffects}
                onChange={setDraftEffects}
                label={t('admin:appearance.seasonalEffectsLabel')}
              />
            </div>
          </div>
        </div>

        {/* Row 2: Curated Theme Pairs */}
        <div className="p-3.5 sm:p-4 flex flex-col gap-3">
          <span className="text-sm font-medium text-slate-900">
            {t('admin:appearance.themePairsLabel')}
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {THEME_PAIR_PRESETS.map((pair) => {
              const isSelected =
                previewPrimary === pair.primary &&
                previewBg === pair.background;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() => handleSelectPair(pair)}
                  aria-pressed={isSelected}
                  className={`p-2 rounded-control border flex items-center gap-2 text-left cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
                    isSelected
                      ? 'border-sky-700 bg-sky-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-full border border-slate-300 inline-flex items-center justify-center shrink-0"
                    style={{ backgroundColor: pair.background }}
                    aria-hidden="true"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: pair.primary }}
                    />
                  </span>
                  <span className="text-xs font-medium text-slate-800 truncate">
                    {t(`admin:appearance.themePairs.${pair.id}`)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: Primary Color */}
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-900">
            {t('admin:appearance.presetsLabel')}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_PRIMARY_COLORS.map((preset) => {
              const isSelected = previewPrimary === preset.hex;
              const swatchContrast = ensureAccessibleTextColor(preset.hex);
              const label = t(`admin:appearance.presets.${preset.id}`);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPrimaryInput(preset.hex)}
                  title={label}
                  aria-label={label}
                  aria-pressed={isSelected}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
                    isSelected
                      ? 'ring-2 ring-slate-900 ring-offset-2'
                      : 'border border-slate-200'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {isSelected && (
                    <CheckIcon
                      className="w-4 h-4"
                      style={{ color: swatchContrast }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <label
                className="relative w-8 h-8 rounded-full border border-slate-300 overflow-hidden cursor-pointer shrink-0"
                style={{ backgroundColor: previewPrimary }}
                title={t('admin:appearance.colorPickerAria')}
              >
                <input
                  type="color"
                  value={previewPrimary}
                  onChange={(e) =>
                    setPrimaryInput(e.target.value.toUpperCase())
                  }
                  aria-label={t('admin:appearance.colorPickerAria')}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              <input
                id="admin-primary-hex-input"
                type="text"
                value={primaryInput}
                onChange={handleHexInput(setPrimaryInput)}
                maxLength={7}
                spellCheck={false}
                placeholder={DEFAULT_PRIMARY_COLOR}
                aria-label={t('admin:appearance.hexInputAria')}
                aria-invalid={!normalizedPrimary}
                className={`h-8 w-24 px-2.5 rounded-control bg-white border text-xs font-mono font-medium text-slate-900 uppercase tabular-nums focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
                  normalizedPrimary
                    ? 'border-slate-200 hover:border-slate-300 focus:border-sky-700'
                    : 'border-red-400 focus:border-red-600'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Row 4: Background Color */}
        <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-900">
            {t('admin:appearance.backgroundLabel')}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_BACKGROUND_COLORS.map((preset) => {
              const isSelected = previewBg === preset.hex;
              const label = t(`admin:appearance.backgroundPresets.${preset.id}`);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBgInput(preset.hex)}
                  title={label}
                  aria-label={label}
                  aria-pressed={isSelected}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
                    isSelected
                      ? 'ring-2 ring-slate-900 ring-offset-2 border border-slate-300'
                      : 'border border-slate-300'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                >
                  {isSelected && (
                    <CheckIcon
                      className="w-4 h-4 text-slate-800"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <label
                className="relative w-8 h-8 rounded-full border border-slate-300 overflow-hidden cursor-pointer shrink-0"
                style={{ backgroundColor: previewBg }}
                title={t('admin:appearance.backgroundPickerAria')}
              >
                <input
                  type="color"
                  value={previewBg}
                  onChange={(e) => setBgInput(e.target.value.toUpperCase())}
                  aria-label={t('admin:appearance.backgroundPickerAria')}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </label>

              <input
                id="admin-background-hex-input"
                type="text"
                value={bgInput}
                onChange={handleHexInput(setBgInput)}
                maxLength={7}
                spellCheck={false}
                placeholder={DEFAULT_BACKGROUND_COLOR}
                aria-label={t('admin:appearance.backgroundHexAria')}
                aria-invalid={!normalizedBg}
                className={`h-8 w-24 px-2.5 rounded-control bg-white border text-xs font-mono font-medium text-slate-900 uppercase tabular-nums focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 ${
                  normalizedBg
                    ? 'border-slate-200 hover:border-slate-300 focus:border-sky-700'
                    : 'border-red-400 focus:border-red-600'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Row 5: Live WCAG Contrast Guardrail */}
        <div
          className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            pairCheck.valid ? 'bg-emerald-50/40' : 'bg-amber-50/70'
          }`}
        >
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {pairCheck.valid ? (
                <Badge variant="mastered" dot>
                  {t('admin:appearance.contrastOk')}
                </Badge>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <ExclamationTriangleIcon
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('admin:appearance.contrastWarning')}</span>
                </span>
              )}
              <span className="text-xs text-slate-600 tabular-nums">
                {t('admin:appearance.bgContrastLabel')}:{' '}
                <strong className="text-slate-900">
                  {pairCheck.primaryOnBgRatio}:1
                </strong>
              </span>
              <span className="text-xs text-slate-600 tabular-nums">
                {t('admin:appearance.primaryContrastLabel')}:{' '}
                <strong className="text-slate-900">
                  {pairCheck.primaryOnCardRatio}:1
                </strong>
              </span>
            </div>

            {!pairCheck.valid && pairCheck.reasons.length > 0 && (
              <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-amber-800">
                {pairCheck.reasons.map((code) => (
                  <li key={code}>
                    {t(`admin:appearance.contrastReasons.${code}`)}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!pairCheck.valid && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAutoFix}
              className="shrink-0 self-start sm:self-auto"
            >
              <SparklesIcon className="w-4 h-4" aria-hidden="true" />
              <span>{t('admin:appearance.autoFixBtn')}</span>
            </Button>
          )}
        </div>

        {/* Row 6: Live Interface & Seasonal Hero Preview */}
        <div className="p-3.5 sm:p-4 flex flex-col gap-3">
          <span className="text-sm font-medium text-slate-900">
            {t('admin:appearance.previewLabel')}
          </span>

          <div
            style={previewCssVars}
            className="p-3.5 sm:p-4 rounded-surface bg-slate-50 border border-slate-200 flex flex-col gap-3.5"
          >
            {/* Seasonal Hero Mini Preview */}
            <div
              className="relative overflow-hidden rounded-surface px-4 py-4 min-h-[112px] flex items-center"
              style={{ backgroundColor: activeSeasonConfig.heroCream }}
            >
              <img
                src={previewHeroImg}
                alt=""
                aria-hidden="true"
                className="hidden sm:block absolute inset-y-0 right-0 w-[82%] h-full object-cover object-[right_38%] pointer-events-none select-none [mask-image:linear-gradient(to_right,transparent_0%,transparent_10%,black_32%)]"
              />
              {draftEffects && (
                <SeasonalHeroEffect
                  effectType={activeSeasonConfig.effectType}
                />
              )}
              <div className="relative z-10 flex flex-col gap-1 max-w-sm">
                <span className="text-[11px] font-medium text-slate-600">
                  {t('admin:appearance.previewGreeting')}
                </span>
                <p className="font-jp text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                  {t(activeSeasonConfig.greetingKey)}
                </p>
              </div>
            </div>

            {/* Interactive Controls Sample */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-slate-100 border border-slate-200 rounded-full gap-0.5">
                <span
                  style={{ color: previewPrimary }}
                  className="px-3.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold select-none"
                >
                  {t('admin:appearance.previewTabActive')}
                </span>
                <span className="px-3.5 py-1 rounded-full text-xs font-medium text-slate-600 select-none">
                  {t('admin:appearance.previewTabInactive')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  tabIndex={-1}
                  style={{
                    backgroundColor: previewPrimary,
                    color: contrastTextColor,
                    borderColor: previewPrimary,
                  }}
                  className="h-8 px-3.5 text-xs font-semibold rounded-full border inline-flex items-center justify-center pointer-events-none select-none"
                >
                  {t('admin:appearance.previewPrimaryBtn')}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  className="h-8 px-3.5 text-xs font-medium rounded-full border border-slate-300 bg-white text-slate-800 inline-flex items-center justify-center pointer-events-none select-none"
                >
                  {t('admin:appearance.previewSecondaryBtn')}
                </button>
              </div>
            </div>

            {/* Learning Card Header & Progress Bar Sample */}
            <div className="p-3 sm:p-3.5 bg-white border border-slate-200 rounded-surface flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    style={{
                      backgroundColor: previewPrimary,
                      color: contrastTextColor,
                      borderColor: previewPrimary,
                    }}
                    className="h-[22px] px-2.5 text-[11px] font-medium leading-none rounded-full border inline-flex items-center justify-center"
                  >
                    N3
                  </span>
                  <Badge variant="lesson">
                    {t('admin:appearance.previewLesson')}
                  </Badge>
                  <Badge variant="learned" dot>
                    {t('admin:appearance.previewLearned')}
                  </Badge>
                </div>
                <span className="text-xs font-medium text-slate-600 tabular-nums">
                  12 / 25
                </span>
              </div>

              <div className="w-full h-1.5 sm:h-2 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  style={{
                    width: '32%',
                    backgroundColor: previewPrimaryPalette[300],
                  }}
                  className="h-full transition-all duration-300"
                />
                <div
                  style={{ width: '16%', backgroundColor: previewPrimary }}
                  className="h-full transition-all duration-300"
                />
                <div
                  style={{ width: '4%' }}
                  className="h-full bg-emerald-600 transition-all duration-300"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-3.5 sm:px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={saving || isDefaultDraft}
          onClick={handleResetToDefault}
          className="w-full sm:w-auto"
        >
          <ArrowPathIcon className="w-4 h-4" aria-hidden="true" />
          <span>{t('admin:appearance.resetDefault')}</span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          disabled={saving || !isDirty || !pairCheck.valid}
          onClick={handleSave}
          className="w-full sm:w-auto"
        >
          <CheckIcon className="w-4 h-4" aria-hidden="true" />
          <span>
            {saving
              ? t('common:actions.saving')
              : t('admin:appearance.saveAction')}
          </span>
        </Button>
      </div>
    </Card>
  );
}
