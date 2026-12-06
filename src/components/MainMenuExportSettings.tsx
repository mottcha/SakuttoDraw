import type { AppLang, ExportFormat } from '../types/annotator';
import { EXPORT_TOGGLE_DEFS } from '../annotator/quickAnnotator/constants';
import { notifyRuntimeChange, runtime } from '../annotator/quickAnnotator/runtime';
import { getMessages } from '../i18n/messages';
import {
  applyExportPreset,
  normalizeFormat,
  resolveExportPreset,
  savePrefs,
} from '../services/storageBridge';
import { Icon } from './Icon';
import { handleRadioGroupKeyDown, useRuntimeChangeTick } from './PanelPrimitives';

const PRESET_OPTIONS = ['screenshot', 'whiteboard'] as const;
const FORMAT_OPTIONS: readonly ExportFormat[] = ['png', 'svg'];

function ExportPreviewDiagram() {
  return (
    <svg
      className="exq-exp-diagram"
      width={112}
      height={44}
      viewBox="0 0 112 44"
      fill="none"
      aria-hidden="true"
    >
      <rect className="exq-exp-d-win" x={6} y={4} width={54} height={36} rx={5} strokeWidth={1.4} />
      <rect className="exq-exp-d-bar" x={12} y={9} width={22} height={3} rx={1.5} />
      <rect className="exq-exp-d-box" x={11} y={15} width={44} height={20} rx={3.5} strokeWidth={1.8} />
      <path
        className="exq-exp-d-accent"
        d="M77 17 C70 17 65 20 60 24"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <path
        className="exq-exp-d-accent"
        d="M64 20.5 L59.5 24.5 L65 25.5"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        className="exq-exp-d-accent"
        x1={81}
        y1={15}
        x2={104}
        y2={15}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
      <line
        className="exq-exp-d-accent"
        x1={81}
        y1={21}
        x2={98}
        y2={21}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MainMenuExportSettings({ lang }: { lang: AppLang }) {
  useRuntimeChangeTick();
  const t = getMessages(lang);
  const opts = runtime.prefs.exportOpts;
  const curPreset = resolveExportPreset(opts);
  const curFmt = normalizeFormat(opts.format);
  const accOpen = runtime.expAccOpen;
  const advOpen = runtime.expAdvAccOpen;

  const sep = lang === 'ja-JP' ? '・' : ' · ';
  const baseSummary =
    curPreset === 'screenshot'
      ? t.exportPresetSummaryScreenshot
      : curPreset === 'whiteboard'
        ? t.exportPresetSummaryWhiteboard
        : t.exportPresetSummaryCustom;
  const fullSummary = opts.darkMode ? `${baseSummary}${sep}${t.exportSummaryDarkTag}` : baseSummary;

  const badgeParts: string[] = [];
  if (curPreset === 'custom') badgeParts.push(t.exportPresetSummaryCustom);
  if (opts.darkMode) badgeParts.push(t.exportSummaryDarkTag);
  const badgeText = badgeParts.join(sep);

  const presetSegClass = `exq-exp-preset-seg${
    curPreset === 'whiteboard' ? ' exq-exp-tabs--right' : ''
  }${curPreset === 'custom' ? ' exq-exp-tabs--custom' : ''}`;

  const stageClass = `exq-exp-stage${!opts.background ? ' exq-exp-stage--transparent' : ''}${
    !opts.padding ? ' exq-exp-stage--tight' : ''
  }${opts.darkMode ? ' exq-exp-stage--dark' : ''}`;

  return (
    <div
      className={`exq-main-export-root${accOpen ? ' exq-acc-open' : ''}`}
      data-exq-export-settings="1"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="exq-acc-flat-btn"
        data-exq-exp-acc-toggle="1"
        aria-expanded={accOpen}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          runtime.expAccOpen = !runtime.expAccOpen;
          notifyRuntimeChange();
        }}
      >
        <Icon name="sliders" size={16} strokeWidth={1.5} />
        <span>{t.exportSettings}</span>
        <span className="exq-acc-chev">
          <Icon name="caret" size={12} viewBox="0 0 12 12" strokeWidth={1.8} />
        </span>
      </button>

      <div className="exq-acc-nest">
        <div className="exq-exp-card">
          <div
            className={presetSegClass}
            role="radiogroup"
            aria-label={t.exportPresetLabel}
            onKeyDown={handleRadioGroupKeyDown}
          >
            <div className="exq-exp-tab-indicator" aria-hidden="true" />
            {PRESET_OPTIONS.map((preset) => {
              const label =
                preset === 'screenshot' ? t.exportPresetScreenshot : t.exportPresetWhiteboard;
              const active = curPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`exq-exp-preset-btn${active ? ' exq-active' : ''}`}
                  data-exq-exp-preset={preset}
                  title={label}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    runtime.prefs.exportOpts = applyExportPreset(runtime.prefs.exportOpts, preset);
                    savePrefs(runtime.prefs);
                    notifyRuntimeChange();
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            className={stageClass}
            role="img"
            data-exq-exp-summary="1"
            aria-label={fullSummary}
            title={fullSummary}
          >
            <div className="exq-exp-sheet" aria-hidden="true" />
            <div className="exq-exp-crop" aria-hidden="true">
              <span className="exq-exp-corner exq-exp-corner--tl" />
              <span className="exq-exp-corner exq-exp-corner--tr" />
              <span className="exq-exp-corner exq-exp-corner--bl" />
              <span className="exq-exp-corner exq-exp-corner--br" />
            </div>
            <ExportPreviewDiagram />
            <span
              className={`exq-exp-stage-badge${badgeParts.length > 0 ? ' exq-visible' : ''}`}
              aria-hidden="true"
            >
              {badgeText}
            </span>
          </div>
        </div>

        <div className="exq-scale-row">
          <span>{t.exportFormat}</span>
          <div
            className="exq-scale-seg exq-fmt-seg"
            role="radiogroup"
            aria-label={t.exportFormat}
            onKeyDown={handleRadioGroupKeyDown}
          >
            {FORMAT_OPTIONS.map((fmt) => {
              const active = curFmt === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={active ? 'exq-active' : undefined}
                  data-exq-format={fmt}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    runtime.prefs.exportOpts.format = fmt;
                    savePrefs(runtime.prefs);
                    notifyRuntimeChange();
                  }}
                >
                  {fmt.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {curFmt === 'svg' && (
          <div
            className="exq-exp-redact-note exq-exp-redact-note--warn"
            data-exq-exp-redact-note="svg"
          >
            <Icon name="alertTriangle" size={13} strokeWidth={1.9} />
            <span>{t.exportRedactSvgNotice}</span>
          </div>
        )}

        <div className={`exq-exp-adv-root${advOpen ? ' exq-open' : ''}`} data-exq-exp-adv="1">
          <button
            type="button"
            className="exq-exp-adv-toggle"
            data-exq-exp-adv-toggle="1"
            aria-expanded={advOpen}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              runtime.expAdvAccOpen = !runtime.expAdvAccOpen;
              notifyRuntimeChange();
            }}
          >
            <span>{t.exportAdvancedSettings}</span>
            <span className="exq-exp-adv-chev">
              <Icon name="caret" size={11} viewBox="0 0 12 12" strokeWidth={1.8} />
            </span>
          </button>

          <div className="exq-exp-adv-nest">
            {EXPORT_TOGGLE_DEFS.map((def) => {
              const label = t[def.msgKey];
              const rawOn = !!opts[def.key];
              const on = def.key === 'background' ? !rawOn : rawOn;
              return (
                <button
                  key={def.key}
                  type="button"
                  className={`exq-opt-row${on ? ' exq-on' : ''}`}
                  role="switch"
                  aria-checked={on}
                  aria-label={label}
                  data-exq-exp-opt={def.key}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    runtime.prefs.exportOpts[def.key] = !runtime.prefs.exportOpts[def.key];
                    savePrefs(runtime.prefs);
                    notifyRuntimeChange();
                  }}
                >
                  <span className="exq-opt-label">{label}</span>
                  <span className={`exq-switch${on ? ' exq-on' : ''}`} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
