import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { AppLang, CjkLang, FontProfile } from '../types/annotator';
import { cjkFontManifest, formatBytesToMB } from '../annotator/cjkFontManager';
import { applyCodeLigatures, applyFontProfile, runtime } from '../annotator/quickAnnotator/runtime';
import { EXCALIDRAW_SELECTORS } from '../excalidraw/domContract';
import { getMessages, type MessageCatalog } from '../i18n/messages';
import { resolveFontProfile } from '../services/storageBridge';
import { Icon } from './Icon';
import {
  getExcalidrawPortalTarget,
  handleRadioGroupKeyDown,
  PanelHeader,
  useRuntimeChangeTick,
} from './PanelPrimitives';
import {
  refreshCjkCacheStatuses,
  toggleLanguageFontCache,
  useCjkFontCacheState,
} from './cjkFontStore';
import { closeExcalidrawMainMenu, useMainMenuSubmenuDismiss } from './useOutsideDismiss';

type FontSlotId = 'hand-drawn' | 'normal' | 'pop' | 'code' | 'code-hand';

const FONT_PROFILE_ORDER: readonly FontProfile[] = ['default', 'ja', 'ko', 'zh-CN', 'zh-TW'] as const;

type SlotPackAction =
  | { kind: 'pack'; pack: CjkLang }
  | { kind: 'shared'; sharedPack: CjkLang }
  | { kind: 'default-cjk' }
  | { kind: 'builtin' };

interface FontSlotDef {
  id: FontSlotId;
  renderIcon: () => ReactNode;
  getLabel: (t: MessageCatalog) => string;
  getSubtitle: (profile: FontProfile, codeLigatures: boolean) => string;
  getPackAction: (profile: FontProfile) => SlotPackAction;
}

const FONT_SLOT_DEFS: readonly FontSlotDef[] = [
  {
    id: 'hand-drawn',
    renderIcon: () => <Icon name="fontSettings" size={13} strokeWidth={2} />,
    getLabel: (t) => t.fontLabelHandDrawn,
    getSubtitle: (profile) => {
      if (profile === 'ja') return 'Excalifont + SetoJP';
      if (profile === 'ko') return 'Excalifont + Gamja Flower';
      if (profile === 'zh-TW') return 'Excalifont + SakuttoTwHand';
      return 'Excalifont + Xiaolai';
    },
    getPackAction: (profile) => {
      if (profile === 'ja') return { kind: 'pack', pack: 'ja' };
      if (profile === 'ko') return { kind: 'pack', pack: 'koHand' };
      if (profile === 'zh-CN') return { kind: 'pack', pack: 'zh' };
      if (profile === 'zh-TW') return { kind: 'pack', pack: 'zhTwHand' };
      return { kind: 'default-cjk' };
    },
  },
  {
    id: 'normal',
    renderIcon: () => <span className="exq-font-slot-glyph">A</span>,
    getLabel: (t) => t.fontLabelNormal,
    getSubtitle: (profile) => {
      if (profile === 'ja') return 'BIZ UDPGothic Bold';
      if (profile === 'ko') return 'SakuttoKoSans (Pretendard 600)';
      if (profile === 'zh-CN') return 'Noto Sans SC SemiBold';
      if (profile === 'zh-TW') return 'Noto Sans TC SemiBold';
      return 'Nunito';
    },
    getPackAction: (profile) => {
      if (profile === 'ja') return { kind: 'pack', pack: 'jaStandard' };
      if (profile === 'ko') return { kind: 'pack', pack: 'koStandard' };
      if (profile === 'zh-CN') return { kind: 'pack', pack: 'zhCnStandard' };
      if (profile === 'zh-TW') return { kind: 'pack', pack: 'zhTwStandard' };
      return { kind: 'builtin' };
    },
  },
  {
    id: 'pop',
    renderIcon: () => (
      <span className="exq-font-slot-glyph" style={{ fontWeight: 800 }}>
        H
      </span>
    ),
    getLabel: (t) => t.fontLabelPop,
    getSubtitle: (profile) => {
      if (profile === 'ja') return 'Lilita One + GenSenRounded2 PJP';
      if (profile === 'ko') return 'Lilita One + Resource Han Rounded KR';
      if (profile === 'zh-CN') return 'Lilita One + Resource Han Rounded CN';
      if (profile === 'zh-TW') return 'Lilita One + GenSenRounded2 TW';
      return 'Lilita One';
    },
    getPackAction: (profile) => {
      if (profile === 'ja') return { kind: 'pack', pack: 'jaPop' };
      if (profile === 'ko') return { kind: 'pack', pack: 'koPop' };
      if (profile === 'zh-CN') return { kind: 'pack', pack: 'zhCnPop' };
      if (profile === 'zh-TW') return { kind: 'pack', pack: 'zhTwPop' };
      return { kind: 'builtin' };
    },
  },
  {
    id: 'code',
    renderIcon: () => <Icon name="code" size={13} strokeWidth={1.9} />,
    getLabel: (t) => t.fontLabelCode,
    getSubtitle: (profile, codeLigatures) => {
      if (profile === 'ja') return codeLigatures ? 'SakuttoCode LG' : 'SakuttoCode';
      if (profile === 'ko') return codeLigatures ? 'SakuttoKoCode LG' : 'SakuttoKoCode';
      if (profile === 'zh-CN') return codeLigatures ? 'Sarasa Mono SC' : 'Sarasa Fixed SC';
      if (profile === 'zh-TW') return codeLigatures ? 'Sarasa Mono TC' : 'Sarasa Fixed TC';
      return codeLigatures ? 'Cascadia Code' : 'Cascadia Mono';
    },
    getPackAction: (profile) => {
      if (profile === 'ja') return { kind: 'pack', pack: 'jaCode' };
      if (profile === 'ko') return { kind: 'pack', pack: 'koCode' };
      if (profile === 'zh-CN') return { kind: 'pack', pack: 'zhCnCode' };
      if (profile === 'zh-TW') return { kind: 'pack', pack: 'zhTwCode' };
      return { kind: 'builtin' };
    },
  },
  {
    id: 'code-hand',
    renderIcon: () => <Icon name="code" size={13} strokeWidth={1.9} />,
    getLabel: (t) => t.fontLabelCodeHandDrawn,
    getSubtitle: (profile) => {
      if (profile === 'ja') return 'Comic Shanns (1:2) + SetoJP';
      if (profile === 'ko') return 'Comic Shanns (1:2) + Gamja Flower';
      if (profile === 'zh-CN') return 'Comic Shanns (1:2) + Xiaolai';
      if (profile === 'zh-TW') return 'Comic Shanns (1:2) + SakuttoTwHand';
      return 'Comic Shanns';
    },
    getPackAction: (profile) => {
      if (profile === 'ja') return { kind: 'shared', sharedPack: 'ja' };
      if (profile === 'ko') return { kind: 'shared', sharedPack: 'koHand' };
      if (profile === 'zh-CN') return { kind: 'shared', sharedPack: 'zh' };
      if (profile === 'zh-TW') return { kind: 'shared', sharedPack: 'zhTwHand' };
      return { kind: 'builtin' };
    },
  },
] as const;

interface FontCreditEntry {
  name: string;
  author: string;
  license: string;
  getUsage: (t: MessageCatalog) => string;
}

const FONT_CREDITS: readonly FontCreditEntry[] = [
  {
    name: 'Excalifont',
    author: 'Excalidraw',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelHandDrawn,
  },
  {
    name: 'SetoJP (KosefontP-JP / SetoFont)',
    author: 'Nozomi Seto (瀬戸のぞみ) / LXGW',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelHandDrawn} / ${t.fontLabelCodeHandDrawn}`,
  },
  {
    name: 'Xiaolai (小赖字体)',
    author: 'LXGW (based on SetoFont)',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelHandDrawn} / ${t.fontLicenseCjkFallback}`,
  },
  {
    name: 'BIZ UDPGothic (Bold)',
    author: 'The BIZ UDGothic Project Authors (Morisawa Inc.)',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelNormal,
  },
  {
    name: 'Nunito',
    author: 'The Nunito Project Authors',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelNormal,
  },
  {
    name: 'Lilita One',
    author: 'Juan Montoreano',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelPop,
  },
  {
    name: 'SakuttoJpPop (subset of GenSenRounded2 PJP Heavy)',
    author: 'Adobe / ButTaiwan',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelPop,
  },
  {
    name: 'SakuttoCode (subset of UDEV Gothic)',
    author: 'Yuko Otawara / JetBrains Mono / BIZ UDGothic / Nerd Fonts',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelCode,
  },
  {
    name: 'SakuttoKoHand (subset of Gamja Flower)',
    author: 'YoonDesign Inc.',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelHandDrawn} / ${t.fontLabelCodeHandDrawn} (KO)`,
  },
  {
    name: 'SakuttoKoSans (subset of Pretendard SemiBold)',
    author: 'Kil Hyung-jin / Adobe / Inter / M+ FONTS',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelNormal} (KO)`,
  },
  {
    name: 'SakuttoKoPop (subset of Resource Han Rounded KR Heavy)',
    author: 'Cyano Hao / Adobe',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelPop} (KO)`,
  },
  {
    name: 'SakuttoKoCode (subset of D2Coding v1.4.0)',
    author: 'NAVER Corporation',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelCode} (KO)`,
  },
  {
    name: 'SakuttoScSans / SakuttoTwSans (subset of Noto Sans SC / TC)',
    author: 'Google Inc. / Adobe',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelNormal} (SC / TC)`,
  },
  {
    name: 'SakuttoScPop (subset of Resource Han Rounded CN Heavy)',
    author: 'Cyano Hao / Adobe',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelPop} (SC)`,
  },
  {
    name: 'SakuttoTwHand (subset of cjkFonts AllSeto v1.11)',
    author: 'cjkFonts.io / Nozomi Seto (瀬戸のぞみ)',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelHandDrawn} / ${t.fontLabelCodeHandDrawn} (TC)`,
  },
  {
    name: 'SakuttoTwPop (subset of GenSenRounded2 TW Heavy)',
    author: 'Adobe / ButTaiwan',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelPop} (TC)`,
  },
  {
    name: 'SakuttoScCode / SakuttoTwCode (subset of Sarasa Gothic)',
    author: 'Renzhi Li (Belleve Invis) / Inter / Adobe / Google Inc.',
    license: 'SIL OFL 1.1',
    getUsage: (t) => `${t.fontLabelCode} (SC / TC)`,
  },
  {
    name: 'Cascadia Code / Mono',
    author: 'Microsoft Corporation',
    license: 'SIL OFL 1.1',
    getUsage: (t) => t.fontLabelCode,
  },
  {
    name: 'Comic Shanns / Narrow500',
    author: 'Shannon Miwa / Jesus Gonzalez / SakuttoDraw',
    license: 'MIT License',
    getUsage: (t) => t.fontLabelCodeHandDrawn,
  },
] as const;

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Standalone font license and attribution modal rendered outside Excalidraw's MainMenu tree.
 */
export function FontLicenseModal({
  lang,
  open,
  onClose,
  returnFocusRef,
}: {
  lang: AppLang;
  open: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const licenseBackdropRef = useRef<HTMLDivElement | null>(null);
  const licenseCloseRef = useRef<HTMLButtonElement | null>(null);
  const licenseDialogRef = useRef<HTMLDivElement | null>(null);
  const wasModalOpenRef = useRef(false);
  const pointerDownOnBackdropRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const licenseTitleId = useId();

  useEffect(() => {
    if (open) {
      wasModalOpenRef.current = true;
      licenseCloseRef.current?.focus();
    } else if (wasModalOpenRef.current) {
      wasModalOpenRef.current = false;
      pointerDownOnBackdropRef.current = false;
      const returnTarget = returnFocusRef?.current;
      if (returnTarget?.isConnected) {
        returnTarget.focus();
      } else if (typeof document !== 'undefined') {
        document.querySelector<HTMLElement>(EXCALIDRAW_SELECTORS.mainMenuTrigger)?.focus();
      }
    }
  }, [open, returnFocusRef]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation?.();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab') {
        const dialog = licenseDialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  useEffect(() => {
    const backdrop = open ? licenseBackdropRef.current : null;
    if (!backdrop) return;
    // Stop copy/cut from bubbling to Excalidraw's document listener without preventing native text copy
    const stopClipboardBubble = (e: Event) => {
      e.stopPropagation();
    };
    backdrop.addEventListener('copy', stopClipboardBubble);
    backdrop.addEventListener('cut', stopClipboardBubble);
    return () => {
      backdrop.removeEventListener('copy', stopClipboardBubble);
      backdrop.removeEventListener('cut', stopClipboardBubble);
    };
  }, [open]);

  if (!open) return null;
  const portalTarget = getExcalidrawPortalTarget();
  if (!portalTarget) return null;

  const t = getMessages(lang);

  return createPortal(
    <div
      ref={licenseBackdropRef}
      className="exq-font-license-backdrop"
      data-exq-font-license-modal="1"
      data-prevent-outside-click="true"
      role="dialog"
      aria-modal="true"
      aria-labelledby={licenseTitleId}
      onKeyDown={(e) => {
        e.stopPropagation();
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerDownOnBackdropRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        e.stopPropagation();
        const startedOnBackdrop = pointerDownOnBackdropRef.current;
        pointerDownOnBackdropRef.current = false;
        if (startedOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={licenseDialogRef}
        className="exq-font-license-dialog"
        tabIndex={-1}
        onPointerDown={(e) => {
          pointerDownOnBackdropRef.current = false;
          e.stopPropagation();
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="exq-font-license-dialog-head">
          <h2 id={licenseTitleId} className="exq-font-license-dialog-title">
            <Icon name="info" size={14} strokeWidth={2} />
            <span>{t.fontLicensesButton}</span>
          </h2>
          <button
            ref={licenseCloseRef}
            type="button"
            className="exq-pref-close-btn"
            data-exq-font-licenses-close="1"
            aria-label={t.closeLabel}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
          >
            <Icon name="close" size={13} strokeWidth={2.2} />
          </button>
        </div>
        <div className="exq-font-license-list">
          {FONT_CREDITS.map((credit) => (
            <div key={credit.name} className="exq-font-license-item">
              <div className="exq-font-license-row-top">
                <span className="exq-font-license-name">{credit.name}</span>
                <span className="exq-font-license-badge">{credit.license}</span>
              </div>
              <div className="exq-font-license-row-sub">
                <span className="exq-font-license-author">
                  {t.fontLicenseAuthorPrefix}: {credit.author}
                </span>
                <span className="exq-font-license-usage">{credit.getUsage(t)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    portalTarget,
  );
}

export function FontSettingsPanel({
  lang,
  onOpenLicenseModal,
}: {
  lang: AppLang;
  onOpenLicenseModal?: () => void;
}) {
  useRuntimeChangeTick();
  const cjkState = useCjkFontCacheState();
  const [otherCjkOpen, setOtherCjkOpen] = useState(false);
  const [localLicenseModalOpen, setLocalLicenseModalOpen] = useState(false);
  const licenseBtnRef = useRef<HTMLButtonElement | null>(null);

  useMainMenuSubmenuDismiss();

  useEffect(() => {
    let cancelled = false;
    refreshCjkCacheStatuses(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, []);

  const t = getMessages(lang);
  const activeProfile = resolveFontProfile({
    lang,
    preferredFontProfile: runtime.prefs.preferredFontProfile,
    preferJpFont: runtime.prefs.preferJpFont,
  });
  const codeLigaturesActive = runtime.prefs.codeLigatures;

  const renderPackActionButton = (cjkLang: CjkLang) => {
    const meta = cjkFontManifest.sets[cjkLang];
    const sizeLabel = formatBytesToMB(meta.totalBytes);
    const status = cjkState.statuses[cjkLang];
    const langName = t.cjkLangName[cjkLang];
    const titleText =
      status === 'installed'
        ? `${langName} (${sizeLabel}) — ${t.fontDelete}`
        : `${langName} (${sizeLabel}) — ${t.fontDownload}`;

    let buttonLabel: string;
    if (status === 'downloading') {
      buttonLabel = `${cjkState.progress[cjkLang]}%`;
    } else if (status === 'deleting') {
      buttonLabel = t.fontDeleting;
    } else if (status === 'installed') {
      buttonLabel = t.fontDelete;
    } else {
      buttonLabel = sizeLabel;
    }

    return (
      <button
        key={cjkLang}
        type="button"
        className={`exq-font-action-btn${status === 'installed' ? ' exq-installed' : ''}`}
        data-exq-cjk-row={cjkLang}
        data-exq-cjk-btn={cjkLang}
        data-exq-cjk-state={status}
        title={titleText}
        aria-label={titleText}
        disabled={status === 'downloading' || status === 'deleting'}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void toggleLanguageFontCache(cjkLang, lang);
        }}
      >
        {status === 'installed' ? (
          <Icon name="reset" size={11} strokeWidth={2.2} />
        ) : status === 'uninstalled' ? (
          <Icon name="download" size={11} strokeWidth={2.2} />
        ) : null}
        <span>{buttonLabel}</span>
      </button>
    );
  };

  const renderCjkSubRow = (cjkLang: CjkLang) => {
    const fullName = t.cjkLangName[cjkLang];
    const tagMatch = /^(.+?)\s*(\([^)]+\))$/.exec(fullName);
    return (
      <div key={cjkLang} className="exq-font-cjk-subrow" data-exq-cjk-subrow={cjkLang}>
        <span className="exq-font-cjk-subrow-label">
          {tagMatch ? (
            <>
              {tagMatch[1]}
              <span className="exq-font-cjk-subrow-tag">{tagMatch[2]}</span>
            </>
          ) : (
            fullName
          )}
        </span>
        {renderPackActionButton(cjkLang)}
      </div>
    );
  };

  return (
    <>
      <div
        className="exq-pref-panel exq-font-settings-panel"
        data-exq-font-settings-panel="1"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="exq-pref-group" data-exq-code-ligatures-group="1">
          <PanelHeader
            title={t.prefCodeLigatures}
            closeLabel={t.closeLabel}
            onClose={closeExcalidrawMainMenu}
            closeDataAttr="data-exq-font-settings-close"
          />
          <div
            className="exq-pref-card-grid"
            role="radiogroup"
            aria-label={t.prefCodeLigatures}
            onKeyDown={handleRadioGroupKeyDown}
          >
            <button
              type="button"
              role="radio"
              aria-checked={codeLigaturesActive}
              className={`exq-pref-card${codeLigaturesActive ? ' exq-active' : ''}`}
              data-exq-code-ligatures="on"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                applyCodeLigatures(true);
              }}
            >
              <span>{t.prefCodeLigaturesOn}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={!codeLigaturesActive}
              className={`exq-pref-card${!codeLigaturesActive ? ' exq-active' : ''}`}
              data-exq-code-ligatures="off"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                applyCodeLigatures(false);
              }}
            >
              <span>{t.prefCodeLigaturesOff}</span>
            </button>
          </div>
        </div>

        <div className="exq-font-linked-box">
          <div className="exq-font-linked-head" data-exq-prefer-jp-group="1">
            <div className="exq-pref-group-title">{t.prefPreferJpFont}</div>
            <div
              className="exq-font-seg-track"
              role="radiogroup"
              aria-label={t.prefPreferJpFont}
              onKeyDown={handleRadioGroupKeyDown}
            >
              {FONT_PROFILE_ORDER.map((profile) => {
                const active = activeProfile === profile;
                const legacyAttr =
                  profile === 'ja' ? 'jp' : profile === 'default' ? 'zh' : profile;
                return (
                  <button
                    key={profile}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`exq-font-seg-btn${active ? ' exq-active' : ''}`}
                    data-exq-font-profile={profile}
                    data-exq-prefer-jp-card={legacyAttr}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      applyFontProfile(profile);
                    }}
                  >
                    {t.fontProfileOption[profile]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="exq-font-linked-body">
            <div className="exq-font-slots-title">{t.fontSlotsTitle}</div>
            <div className="exq-font-slot-list">
              {FONT_SLOT_DEFS.map((slot) => {
                const slotLabel = slot.getLabel(t);
                const subtitle = slot.getSubtitle(activeProfile, codeLigaturesActive);
                const packAction = slot.getPackAction(activeProfile);

                const isStacked = packAction.kind === 'default-cjk';

                return (
                  <div
                    key={slot.id}
                    className={`exq-font-slot-row${isStacked ? ' exq-font-slot-row--stacked' : ''}`}
                    data-exq-font-slot={slot.id}
                  >
                    <div className="exq-font-slot-left">
                      <span className="exq-font-slot-icon" aria-hidden="true">
                        {slot.renderIcon()}
                      </span>
                      <div className="exq-font-slot-meta">
                        <div className="exq-font-slot-name">{slotLabel}</div>
                        <div className="exq-font-slot-sub">{subtitle}</div>
                      </div>
                    </div>
                    {packAction.kind === 'default-cjk' ? (
                      <div className="exq-font-cjk-subrows">
                        {renderCjkSubRow('zh')}
                        {renderCjkSubRow('ko')}
                      </div>
                    ) : packAction.kind === 'pack' ? (
                      renderPackActionButton(packAction.pack)
                    ) : packAction.kind === 'shared' ? (
                      <span className="exq-font-shared-badge" data-exq-cjk-shared={packAction.sharedPack}>
                        {t.fontPackSharedHint}
                      </span>
                    ) : (
                      <span className="exq-font-builtin-badge">{t.fontBuiltinBadge}</span>
                    )}
                  </div>
                );
              })}
            </div>

            {activeProfile !== 'default' && (
              <div className="exq-font-other-cjk">
                <button
                  type="button"
                  className="exq-font-other-cjk-toggle"
                  data-exq-other-cjk-toggle="1"
                  aria-expanded={otherCjkOpen}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setOtherCjkOpen((prev) => !prev);
                  }}
                >
                  <span>{t.fontOtherLanguagesTitle}</span>
                  <Icon
                    name="caret"
                    size={12}
                    strokeWidth={2.2}
                    className={otherCjkOpen ? 'exq-caret-open' : undefined}
                  />
                </button>
                {otherCjkOpen && (
                  <div className="exq-font-cjk-subrows exq-font-cjk-subrows--boxed">
                    {activeProfile !== 'zh-CN' && renderCjkSubRow('zh')}
                    {activeProfile !== 'ko' && renderCjkSubRow('ko')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <button
          ref={licenseBtnRef}
          type="button"
          className="exq-font-license-footer-btn"
          data-exq-font-licenses-btn="1"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (onOpenLicenseModal) {
              closeExcalidrawMainMenu();
              onOpenLicenseModal();
            } else {
              setLocalLicenseModalOpen(true);
            }
          }}
        >
          <span className="exq-font-license-footer-left">
            <Icon name="info" size={13} strokeWidth={2} />
            <span>{t.fontLicensesButton}</span>
          </span>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      {!onOpenLicenseModal && (
        <FontLicenseModal
          lang={lang}
          open={localLicenseModalOpen}
          onClose={() => setLocalLicenseModalOpen(false)}
          returnFocusRef={licenseBtnRef}
        />
      )}
    </>
  );
}
