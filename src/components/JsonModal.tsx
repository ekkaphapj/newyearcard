import React from 'react';
import { CheckCircle2, Copy, Download, X } from 'lucide-react';
import type { FlexMessage } from '../lib/flex/types';
import type { FlexValidationReport } from '../lib/flex/validator';

export interface JsonModalProps {
  open: boolean;
  flexMessage: FlexMessage;
  validation: FlexValidationReport;
  onClose: () => void;
  onCopyJson: () => void;
  onExportJson: () => void;
}

export const JsonModal: React.FC<JsonModalProps> = ({
  open,
  flexMessage,
  validation,
  onClose,
  onCopyJson,
  onExportJson,
}) => {
  if (!open) return null;

  const formattedJson = JSON.stringify(flexMessage, null, 2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="LINE Flex Message JSON"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-200/25 bg-[#0B1222] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-serif-thai text-base font-semibold text-amber-100">
              LINE Flex Message JSON
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {(validation.byteSize / 1024).toFixed(2)} KB / 30 KB
              </span>
              <span>•</span>
              <span>ความลึก Box: {validation.maxBoxDepth}/20</span>
              <span>•</span>
              <span>altText: {validation.altTextLength}/400 ตัวอักษร</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง JSON"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-[#060A14] p-4">
          <pre className="text-xs leading-relaxed text-amber-100/90">
            <code>{formattedJson}</code>
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-3.5">
          <button
            type="button"
            onClick={onCopyJson}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-4 py-2 text-xs font-medium text-amber-100 transition hover:bg-amber-400/25"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>คัดลอก JSON</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-200"
          >
            <Download className="h-3.5 w-3.5" />
            <span>ดาวน์โหลดไฟล์ .json</span>
          </button>
        </div>
      </div>
    </div>
  );
};
