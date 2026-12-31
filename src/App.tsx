import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Edit3,
  Eye,
  FolderHeart,
  LogIn,
  RefreshCw,
  Send,
  ShieldCheck,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  createDefaultCardData,
  EVENT_CONFIG,
  replaceYearTokens,
} from './constants/defaults';
import { GREETING_TEMPLATES } from './data/templates';
import { generateFlexMessage, getThemeDefinition, validateFlexMessage } from './lib/flex';
import { LiffGreetingService } from './lib/liff/service';
import type { LiffStatusSnapshot } from './lib/liff/types';
import {
  createCardRecordId,
  loadDraftCard,
  loadSavedCards,
  saveDraftCard,
  saveSavedCards,
} from './lib/storage/cardStorage';
import type {
  GreetingCardData,
  GreetingTemplate,
  SavedCardRecord,
  ThemeId,
  ToastItem,
  ToastVariant,
  YearFormat,
} from './types/card';
import { CardEditor } from './components/CardEditor';
import { JsonModal } from './components/JsonModal';
import { LineChatPreview } from './components/LineChatPreview';
import { SavedCardsPanel } from './components/SavedCardsPanel';
import { ToastContainer } from './components/ToastContainer';

type MobileTab = 'editor' | 'preview' | 'saved';

export interface AppProps {
  /** Optional injected LIFF service for automated testing */
  liffService?: LiffGreetingService;
  /** Optional public HTTPS origin override */
  publicOrigin?: string;
}

export const App: React.FC<AppProps> = ({ liffService: injectedLiffService, publicOrigin }) => {
  const configuredOrigin = publicOrigin ?? import.meta.env.VITE_PUBLIC_ORIGIN ?? '';

  const serviceRef = useRef<LiffGreetingService | null>(null);
  if (!serviceRef.current) {
    serviceRef.current =
      injectedLiffService ??
      new LiffGreetingService({
        liffId: import.meta.env.VITE_LIFF_ID,
      });
  }
  const liffService = serviceRef.current;

  const [card, setCard] = useState<GreetingCardData>(() => loadDraftCard());
  const [savedCards, setSavedCards] = useState<SavedCardRecord[]>(() => loadSavedCards());
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('editor');
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [liffStatus, setLiffStatus] = useState<LiffStatusSnapshot>(() => ({
    mode: liffService.isPreviewMode() ? 'preview' : 'liff',
    state: liffService.isPreviewMode() ? 'preview-mode' : 'initializing',
    isInClient: false,
    isLoggedIn: false,
    canShareTargetPicker: false,
    profile: null,
    errorMessage: null,
  }));

  const pushToast = useCallback((variant: ToastVariant, title: string, description?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, variant, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const initLiff = useCallback(async () => {
    if (!liffService.isPreviewMode()) {
      setLiffStatus((prev) => ({ ...prev, state: 'initializing', errorMessage: null }));
    }
    const snapshot = await liffService.initialize();
    setLiffStatus(snapshot);
  }, [liffService]);

  useEffect(() => {
    void initLiff();
  }, [initLiff]);

  // Persist current card draft locally (card data only, never LINE tokens)
  useEffect(() => {
    saveDraftCard(card);
  }, [card]);

  // Persist saved recipient cards & favorites locally
  useEffect(() => {
    saveSavedCards(savedCards);
  }, [savedCards]);

  // Generate exact LINE Flex Message JSON used for both sending and Live Preview
  const flexMessage = useMemo(
    () =>
      generateFlexMessage(card, {
        publicOrigin: configuredOrigin || undefined,
        forLocalPreview: false,
      }),
    [card, configuredOrigin],
  );

  const validation = useMemo(() => validateFlexMessage(flexMessage), [flexMessage]);

  // For local dev HTTP preview, use relative `/assets/cards/...` so theme artwork renders seamlessly
  // even before deploying to Cloudflare Pages HTTPS.
  const previewHeroOverrideUrl = useMemo(() => {
    if (card.imageMode !== 'theme') return null;
    return getThemeDefinition(card.themeId).assetPath;
  }, [card.imageMode, card.themeId]);

  const handlePatchCard = useCallback((patch: Partial<GreetingCardData>) => {
    setCard((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectTheme = useCallback((themeId: ThemeId) => {
    setCard((prev) => ({ ...prev, themeId }));
  }, []);

  const handleChangeYearFormat = useCallback((yearFormat: YearFormat) => {
    setCard((prev) => ({
      ...prev,
      yearFormat,
      cardTitle: replaceYearTokens(prev.cardTitle, yearFormat),
      message: replaceYearTokens(prev.message, yearFormat),
    }));
  }, []);

  const handleApplyTemplate = useCallback(
    (template: GreetingTemplate, applyRecommendations: boolean) => {
      setCard((prev) => ({
        ...prev,
        message: replaceYearTokens(template.body, prev.yearFormat),
        ...(applyRecommendations
          ? {
              salutation: template.recommendedSalutation,
              closingText: template.recommendedClosing,
            }
          : {}),
      }));
      pushToast('info', 'นำคำอวยพรมาใช้งานแล้ว', template.title);
    },
    [pushToast],
  );

  const handleRandomTemplate = useCallback(() => {
    const candidates = GREETING_TEMPLATES.filter(
      (tpl) => replaceYearTokens(tpl.body, card.yearFormat).trim() !== card.message.trim(),
    );
    const pool = candidates.length > 0 ? candidates : GREETING_TEMPLATES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    handleApplyTemplate(picked, true);
  }, [card.yearFormat, card.message, handleApplyTemplate]);

  const handleResetCard = useCallback(() => {
    setCard(createDefaultCardData());
    setActiveRecordId(null);
    pushToast('info', 'รีเซ็ตการ์ดเรียบร้อยแล้ว', 'กลับสู่ค่าเริ่มต้นทั้งหมด');
  }, [pushToast]);

  const handleCopyJson = useCallback(async () => {
    const serialized = JSON.stringify(flexMessage, null, 2);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(serialized);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = serialized;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      pushToast('success', 'คัดลอก Flex JSON แล้ว', 'พร้อมนำไปทดสอบใน LINE Flex Message Simulator');
    } catch {
      pushToast('error', 'ไม่สามารถคัดลอกได้', 'กรุณาเปิดดู JSON และคัดลอกด้วยตนเอง');
    }
  }, [flexMessage, pushToast]);

  const handleExportJson = useCallback(() => {
    const serialized = JSON.stringify(flexMessage, null, 2);
    const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeName = (card.recipientName.trim() || card.themeId)
      .replace(/[^\p{L}\p{N}_-]+/gu, '-')
      .slice(0, 40);
    const link = document.createElement('a');
    link.href = url;
    link.download = `newyear-${card.yearFormat}-${safeName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast('success', 'ส่งออกไฟล์ Flex JSON แล้ว', link.download);
  }, [flexMessage, card.recipientName, card.themeId, card.yearFormat, pushToast]);

  const handleSendViaLine = useCallback(async () => {
    if (isSending) return;
    setIsSending(true);
    try {
      const outcome = await liffService.shareGreetingCard(flexMessage);

      switch (outcome.status) {
        case 'sent': {
          // Keep current card data intact so the user can change only the recipient name and send again
          if (activeRecordId) {
            setSavedCards((prev) =>
              prev.map((rec) =>
                rec.id === activeRecordId
                  ? { ...rec, sentCount: rec.sentCount + 1, updatedAt: new Date().toISOString() }
                  : rec,
              ),
            );
          }
          pushToast(
            'success',
            'ส่งการ์ดอวยพรผ่าน LINE สำเร็จ',
            'คงข้อมูลเดิมไว้ให้แล้ว สามารถเปลี่ยนชื่อผู้รับเพื่อส่งใบถัดไปได้ทันที',
          );
          break;
        }
        case 'cancelled': {
          pushToast(
            'info',
            'ยกเลิกการส่งการ์ด',
            'คุณได้ปิดหน้าต่างเลือกผู้รับโดยยังไม่ได้ส่งข้อความ',
          );
          break;
        }
        case 'login-redirect': {
          pushToast('info', 'กำลังนำไปยังหน้าเข้าสู่ระบบ LINE...');
          break;
        }
        case 'preview-mode': {
          pushToast('warning', 'กำลังใช้งานใน Preview Mode', outcome.message);
          break;
        }
        case 'unavailable': {
          pushToast('warning', 'Share Target Picker ไม่พร้อมใช้งาน', outcome.message);
          break;
        }
        case 'error': {
          pushToast('error', 'ส่งการ์ดไม่สำเร็จ', outcome.message);
          break;
        }
      }
    } finally {
      setIsSending(false);
    }
  }, [isSending, liffService, flexMessage, activeRecordId, pushToast]);

  const handleSaveAsNew = useCallback(
    (customLabel?: string, asFavorite = false) => {
      const label =
        customLabel ||
        (card.recipientName.trim()
          ? `${card.salutation} ${card.recipientName.trim()}`.trim()
          : `${getThemeDefinition(card.themeId).nameTh} (${card.yearFormat})`);

      const newRecord: SavedCardRecord = {
        id: createCardRecordId(),
        label,
        card: { ...card },
        isFavorite: asFavorite,
        updatedAt: new Date().toISOString(),
        sentCount: 0,
      };
      setSavedCards((prev) => [newRecord, ...prev]);
      setActiveRecordId(newRecord.id);
      pushToast(
        'success',
        asFavorite ? 'บันทึกเป็นการ์ดโปรดแล้ว' : 'บันทึกการ์ดผู้รับแล้ว',
        label,
      );
    },
    [card, pushToast],
  );

  const handleUpdateActiveRecord = useCallback(() => {
    if (!activeRecordId) return;
    setSavedCards((prev) =>
      prev.map((rec) =>
        rec.id === activeRecordId
          ? { ...rec, card: { ...card }, updatedAt: new Date().toISOString() }
          : rec,
      ),
    );
    pushToast('success', 'อัปเดตการ์ดที่บันทึกแล้ว');
  }, [activeRecordId, card, pushToast]);

  const handleLoadRecord = useCallback(
    (record: SavedCardRecord) => {
      setCard({ ...record.card });
      setActiveRecordId(record.id);
      setMobileTab('editor');
      pushToast('info', 'โหลดการ์ดเรียบร้อยแล้ว', record.label);
    },
    [pushToast],
  );

  const handleDuplicateRecord = useCallback(
    (record: SavedCardRecord) => {
      const copy: SavedCardRecord = {
        ...record,
        id: createCardRecordId(),
        label: `${record.label} (สำเนา)`,
        card: { ...record.card },
        sentCount: 0,
        updatedAt: new Date().toISOString(),
      };
      setSavedCards((prev) => [copy, ...prev]);
      setCard({ ...copy.card });
      setActiveRecordId(copy.id);
      pushToast('info', 'ทำสำเนาการ์ดแล้ว', 'สามารถเปลี่ยนชื่อผู้รับสำหรับใบใหม่ได้ทันที');
    },
    [pushToast],
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setSavedCards((prev) =>
      prev.map((rec) => (rec.id === id ? { ...rec, isFavorite: !rec.isFavorite } : rec)),
    );
  }, []);

  const handleDeleteRecord = useCallback(
    (id: string) => {
      setSavedCards((prev) => prev.filter((rec) => rec.id !== id));
      if (activeRecordId === id) {
        setActiveRecordId(null);
      }
      pushToast('info', 'ลบการ์ดออกจากรายการแล้ว');
    },
    [activeRecordId, pushToast],
  );

  const handleStartNewRecipientCard = useCallback(() => {
    setCard((prev) => ({
      ...prev,
      recipientName: '',
      showRecipient: true,
    }));
    setActiveRecordId(null);
    setMobileTab('editor');
    pushToast('info', 'พร้อมสำหรับผู้รับท่านใหม่', 'คงธีม คำอวยพร และชื่อผู้ส่งเดิมไว้ให้แล้ว');
  }, [pushToast]);

  const chatTitle = card.showRecipient && card.recipientName.trim()
    ? `${card.salutation} ${card.recipientName.trim()}`.trim()
    : 'ห้องสนทนา LINE';

  return (
    <div className="min-h-dvh pb-24 lg:pb-12">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Sticky Luxury Header */}
      <header className="sticky top-0 z-30 border-b border-amber-200/12 bg-[#070B14]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-gradient-to-br from-amber-300/20 via-amber-500/10 to-slate-900 shadow-inner">
              <Sparkles className="h-5 w-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-serif-thai text-base font-bold tracking-wide text-amber-100 sm:text-lg">
                {EVENT_CONFIG.appTitle}
              </h1>
              <p className="truncate text-[11px] text-slate-400">
                LINE Flex Greeting Card • {EVENT_CONFIG.ceYear}
              </p>
            </div>
          </div>

          {/* LIFF Connection Status Pill */}
          <div className="flex shrink-0 items-center gap-2">
            {liffStatus.state === 'preview-mode' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-[11px] font-medium text-amber-200">
                <Eye className="h-3.5 w-3.5" />
                <span>Preview Mode</span>
              </span>
            )}
            {liffStatus.state === 'initializing' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/30 bg-slate-800/70 px-3 py-1 text-[11px] text-slate-300">
                <RefreshCw className="h-3 w-3 animate-spin" />
                <span>กำลังเชื่อมต่อ LINE...</span>
              </span>
            )}
            {liffStatus.state === 'ready' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-medium text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="max-w-[120px] truncate">
                  {liffStatus.profile?.displayName ?? 'พร้อมส่งผ่าน LINE'}
                </span>
              </span>
            )}
            {liffStatus.state === 'needs-login' && (
              <button
                type="button"
                onClick={() => liffService.triggerLogin()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#06C755] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#05b34c]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>เข้าสู่ระบบ LINE</span>
              </button>
            )}
            {liffStatus.state === 'error' && (
              <button
                type="button"
                onClick={() => void initLiff()}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/25"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>ลองเชื่อมต่อใหม่</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="border-t border-white/10 px-4 py-2 lg:hidden">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-950/75 p-1">
            <button
              type="button"
              onClick={() => setMobileTab('editor')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
                mobileTab === 'editor'
                  ? 'bg-amber-300 text-slate-950 shadow-sm'
                  : 'text-slate-300'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>แก้ไขการ์ด</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('preview')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
                mobileTab === 'preview'
                  ? 'bg-amber-300 text-slate-950 shadow-sm'
                  : 'text-slate-300'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>ตัวอย่าง LINE</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('saved')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
                mobileTab === 'saved'
                  ? 'bg-amber-300 text-slate-950 shadow-sm'
                  : 'text-slate-300'
              }`}
            >
              <FolderHeart className="h-3.5 w-3.5" />
              <span>บันทึก ({savedCards.length})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* Contextual Status Banner */}
        {liffStatus.state === 'preview-mode' && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/25 bg-gradient-to-r from-amber-400/10 via-[#0E1629] to-[#0E1629] px-4 py-3 text-xs text-amber-100/90">
            <p className="leading-relaxed">
              <strong className="font-semibold text-amber-200">Preview Mode:</strong>{' '}
              ยังไม่ได้ตั้งค่า <code className="rounded bg-black/40 px-1.5 py-0.5 text-amber-200">VITE_LIFF_ID</code>{' '}
              คุณสามารถออกแบบการ์ด ทดสอบตัวอย่างแบบเรียลไทม์ บันทึกการ์ดโปรด และ Copy/Export Flex JSON ได้ครบทุกฟังก์ชัน
            </p>
          </div>
        )}

        {liffStatus.state === 'error' && liffStatus.errorMessage && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-100"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <p className="font-semibold">ไม่สามารถเริ่มต้น LINE LIFF SDK ได้</p>
                <p className="mt-0.5 text-rose-200/85">{liffStatus.errorMessage}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void initLiff()}
              className="rounded-xl border border-rose-300/35 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/30"
            >
              เชื่อมต่ออีกครั้ง
            </button>
          </div>
        )}

        {/* Main Studio Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Editor + Saved Cards (Desktop shows both; Mobile switches by tab) */}
          <div className="space-y-6 lg:col-span-7">
            <div className={mobileTab === 'editor' ? 'block' : 'hidden lg:block'}>
              <CardEditor
                card={card}
                onChangeCard={handlePatchCard}
                onSelectTheme={handleSelectTheme}
                onChangeYearFormat={handleChangeYearFormat}
                onApplyTemplate={handleApplyTemplate}
                onRandomTemplate={handleRandomTemplate}
                onResetCard={handleResetCard}
              />
            </div>

            <div className={mobileTab === 'saved' ? 'block' : 'hidden lg:block'}>
              <SavedCardsPanel
                records={savedCards}
                activeRecordId={activeRecordId}
                currentRecipientLabel={
                  card.recipientName.trim()
                    ? `${card.salutation} ${card.recipientName.trim()}`.trim()
                    : ''
                }
                onSaveAsNew={handleSaveAsNew}
                onUpdateActive={handleUpdateActiveRecord}
                onLoadRecord={handleLoadRecord}
                onDuplicateRecord={handleDuplicateRecord}
                onToggleFavorite={handleToggleFavorite}
                onDeleteRecord={handleDeleteRecord}
                onStartNewRecipientCard={handleStartNewRecipientCard}
              />
            </div>
          </div>

          {/* Right Column: Sticky Live LINE Chat Preview */}
          <aside
            className={`lg:sticky lg:top-20 lg:col-span-5 ${
              mobileTab === 'preview' ? 'block' : 'hidden lg:block'
            }`}
          >
            <LineChatPreview
              flexMessage={flexMessage}
              validation={validation}
              previewHeroOverrideUrl={previewHeroOverrideUrl}
              chatTitle={chatTitle}
              isSending={isSending}
              isPreviewMode={liffStatus.mode === 'preview'}
              onSendViaLine={() => void handleSendViaLine()}
              onCopyJson={() => void handleCopyJson()}
              onExportJson={handleExportJson}
              onOpenJsonModal={() => setIsJsonModalOpen(true)}
            />
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-amber-200/15 bg-[#070B14]/95 px-3 py-2.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <button
            type="button"
            onClick={handleRandomTemplate}
            aria-label="สุ่มคำอวยพร"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-400/10 text-amber-200 transition active:scale-95"
          >
            <Shuffle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleSaveAsNew()}
            aria-label="บันทึกการ์ด"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-slate-200 transition active:scale-95"
          >
            <BookmarkPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void handleSendViaLine()}
            disabled={isSending || !validation.valid}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#06C755] px-4 text-sm font-semibold text-white shadow-lg transition hover:bg-[#05b34c] active:scale-[0.99] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{isSending ? 'กำลังส่ง...' : 'ส่งการ์ดผ่าน LINE'}</span>
          </button>
        </div>
      </div>

      <JsonModal
        open={isJsonModalOpen}
        flexMessage={flexMessage}
        validation={validation}
        onClose={() => setIsJsonModalOpen(false)}
        onCopyJson={() => void handleCopyJson()}
        onExportJson={handleExportJson}
      />
    </div>
  );
};

export default App;
