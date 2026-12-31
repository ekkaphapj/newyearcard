import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types/card';

export interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const VARIANT_STYLES: Record<
  ToastItem['variant'],
  { border: string; icon: React.ReactNode }
> = {
  success: {
    border: 'border-emerald-400/40 bg-[#0A1F18]/95 text-emerald-100',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />,
  },
  info: {
    border: 'border-amber-300/35 bg-[#12192B]/95 text-amber-100',
    icon: <Info className="h-4 w-4 shrink-0 text-amber-300" />,
  },
  warning: {
    border: 'border-amber-400/45 bg-[#221A0B]/95 text-amber-100',
    icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />,
  },
  error: {
    border: 'border-rose-400/45 bg-[#250F16]/95 text-rose-100',
    icon: <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />,
  },
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed right-4 top-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 shadow-2xl backdrop-blur-md ${style.border}`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11px] leading-relaxed opacity-85">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="ปิดการแจ้งเตือน"
              className="rounded-lg p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
