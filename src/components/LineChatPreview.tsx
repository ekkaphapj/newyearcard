import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Copy,
  Download,
  Menu,
  Monitor,
  Phone,
  Search,
  Send,
  Smartphone,
} from 'lucide-react';
import type { FlexMessage } from '../lib/flex/types';
import type { FlexValidationReport } from '../lib/flex/validator';
import { FlexPreviewRenderer } from './FlexPreviewRenderer';

export interface LineChatPreviewProps {
  flexMessage: FlexMessage;
  validation: FlexValidationReport;
  previewHeroOverrideUrl?: string | null;
  chatTitle: string;
  isSending: boolean;
  isPreviewMode: boolean;
  onSendViaLine: () => void;
  onCopyJson: () => void;
  onExportJson: () => void;
  onOpenJsonModal: () => void;
}

export const LineChatPreview: React.FC<LineChatPreviewProps> = ({
  flexMessage,
  validation,
  previewHeroOverrideUrl,
  chatTitle,
  isSending,
  isPreviewMode,
  onSendViaLine,
  onCopyJson,
  onExportJson,
  onOpenJsonModal,
}) => {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const isGiga = flexMessage.contents.size === 'giga';

  const sizeKb = (validation.byteSize / 1024).toFixed(2);
  const maxKb = Math.round(validation.maxBytes / 1024);

  return (
    <div className="flex flex-col gap-4">
      {/* Top Preview Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/15 bg-[#0E1526]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="text-xs font-medium tracking-wide text-amber-100/90">
            ตัวอย่างห้องแชท LINE ({isGiga ? 'เต็มจอ Giga' : 'มาตรฐาน Mega'})
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/60 p-1">
          <button
            type="button"
            onClick={() => setViewportMode('mobile')}
            aria-label="มุมมองมือถือ"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              viewportMode === 'mobile'
                ? 'bg-amber-400/20 text-amber-200 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>มือถือ</span>
          </button>
          <button
            type="button"
            onClick={() => setViewportMode('desktop')}
            aria-label="มุมมองเดสก์ท็อป"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              viewportMode === 'desktop'
                ? 'bg-amber-400/20 text-amber-200 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>เดสก์ท็อป</span>
          </button>
        </div>
      </div>

      {/* Simulated LINE Chat Frame */}
      <div className="flex justify-center">
        <div
          className={`w-full overflow-hidden rounded-[26px] border border-white/15 bg-[#7494C0] shadow-[0_24px_60px_rgba(0,0,0,0.5)] transition-all duration-300 ${
            viewportMode === 'mobile' ? 'max-w-[400px]' : 'max-w-[500px]'
          }`}
        >
          {/* Authentic LINE Chat Header */}
          <div className="flex items-center justify-between bg-[#5E7FA8]/95 px-3.5 py-3 text-white backdrop-blur-sm">
            <div className="flex min-w-0 items-center gap-2">
              <ChevronLeft className="h-5 w-5 shrink-0 opacity-90" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight">
                  {chatTitle || 'ผู้รับคำอวยพร'}
                </p>
                <p className="text-[10px] text-white/75">
                  LINE Flex Message • {isGiga ? 'Full-Width Giga' : 'Standard Mega'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 opacity-85">
              <Search className="h-4 w-4" />
              <Phone className="h-4 w-4" />
              <Menu className="h-4 w-4" />
            </div>
          </div>

          {/* Chat Canvas */}
          <div className={isGiga ? 'px-2 pb-5 pt-4' : 'px-3.5 pb-5 pt-4'}>
            <div className="mb-4 flex justify-center">
              <span className="rounded-full bg-black/20 px-3 py-0.5 text-[11px] font-medium text-white/90">
                1 มกราคม 2570
              </span>
            </div>

            {/* Outgoing Flex Bubble Row */}
            <div className="flex items-end justify-end gap-1.5">
              <div className="flex shrink-0 flex-col items-end pb-1 text-[10px] leading-tight text-white/90">
                <span>อ่านแล้ว</span>
                <span>00:01</span>
              </div>

              <div
                className={`w-full ${
                  isGiga
                    ? viewportMode === 'mobile'
                      ? 'max-w-[342px]'
                      : 'max-w-[432px]'
                    : viewportMode === 'mobile'
                      ? 'max-w-[295px]'
                      : 'max-w-[340px]'
                }`}
              >
                <FlexPreviewRenderer
                  message={flexMessage}
                  previewHeroOverrideUrl={previewHeroOverrideUrl}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compliance & Payload Telemetry */}
      <div className="rounded-2xl border border-white/10 bg-[#0E1526]/85 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            {validation.valid ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-400" />
            )}
            <span className={validation.valid ? 'font-medium text-emerald-300' : 'font-medium text-rose-300'}>
              {validation.valid ? 'Flex JSON ถูกต้องตามมาตรฐาน LINE' : 'พบข้อผิดพลาดใน Flex JSON'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>
              ขนาด: <strong className="text-slate-200">{sizeKb} KB</strong> / {maxKb} KB
            </span>
            <span>
              altText: <strong className="text-slate-200">{validation.altTextLength}</strong>/400
            </span>
          </div>
        </div>

        {validation.errors.length > 0 && (
          <ul className="mt-2.5 space-y-1 rounded-xl border border-rose-500/30 bg-rose-950/30 p-2.5 text-xs text-rose-200">
            {validation.errors.map((err, idx) => (
              <li key={idx}>• {err.message}</li>
            ))}
          </ul>
        )}

        {validation.warnings.length > 0 && (
          <ul className="mt-2.5 space-y-1 rounded-xl border border-amber-400/25 bg-amber-950/20 p-2.5 text-[11px] leading-relaxed text-amber-200/90">
            {validation.warnings.map((warn, idx) => (
              <li key={idx}>• {warn.message}</li>
            ))}
          </ul>
        )}

        {/* Primary & Secondary Action Buttons */}
        <div className="mt-3.5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onSendViaLine}
            disabled={isSending || !validation.valid}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#06C755] px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(6,199,85,0.28)] transition hover:bg-[#05b34c] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>
              {isSending
                ? 'กำลังเปิดหน้าต่างเลือกผู้รับ LINE...'
                : isPreviewMode
                  ? 'ส่งการ์ดผ่าน LINE (Preview Mode)'
                  : 'ส่งการ์ดอวยพรผ่าน LINE'}
            </span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onCopyJson}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/35 hover:bg-white/[0.08]"
            >
              <Copy className="h-3.5 w-3.5 text-amber-300" />
              <span>Copy JSON</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/35 hover:bg-white/[0.08]"
            >
              <Download className="h-3.5 w-3.5 text-amber-300" />
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={onOpenJsonModal}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/35 hover:bg-white/[0.08]"
            >
              <Code2 className="h-3.5 w-3.5 text-amber-300" />
              <span>ดู JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
