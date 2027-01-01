import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Search, Shuffle } from 'lucide-react';
import { GREETING_CATEGORIES, GREETING_TEMPLATES } from '../data/templates';
import { replaceRecipientToken, replaceYearTokens } from '../constants/defaults';
import type { GreetingCategoryId, GreetingTemplate, YearFormat } from '../types/card';

export interface TemplatePickerProps {
  yearFormat: YearFormat;
  recipientName: string;
  currentMessage: string;
  onApplyTemplate: (template: GreetingTemplate, applyRecommendations: boolean) => void;
  onRandomTemplate: () => void;
}

export const TemplatePicker: React.FC<TemplatePickerProps> = ({
  yearFormat,
  recipientName,
  currentMessage,
  onApplyTemplate,
  onRandomTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<GreetingCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [applySalutationClosing, setApplySalutationClosing] = useState(true);

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return GREETING_TEMPLATES.filter((tpl) => {
      if (selectedCategory !== 'all' && tpl.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      return (
        tpl.title.toLowerCase().includes(query) ||
        tpl.body.toLowerCase().includes(query)
      );
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-3 rounded-2xl border border-amber-200/15 bg-[#0C1222]/85 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-300" />
          <h3 className="font-serif-thai text-sm font-semibold text-amber-100">
            คลังคำอวยพรปีใหม่ ({GREETING_TEMPLATES.length} แบบ)
          </h3>
        </div>

        <button
          type="button"
          onClick={onRandomTemplate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-400/25"
        >
          <Shuffle className="h-3.5 w-3.5" />
          <span>สุ่มคำอวยพร</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
            selectedCategory === 'all'
              ? 'bg-amber-300 text-slate-950'
              : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
          }`}
        >
          ทั้งหมด ({GREETING_TEMPLATES.length})
        </button>
        {GREETING_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
              selectedCategory === cat.id
                ? 'bg-amber-300 text-slate-950'
                : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
            }`}
          >
            {cat.shortLabel}
          </button>
        ))}
      </div>

      {/* Search & Auto-fill option */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาคำอวยพร เช่น สุขภาพ, เกษียณ, คุณพระศรีรัตนตรัย..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 py-2 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={applySalutationClosing}
            onChange={(e) => setApplySalutationClosing(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-white/20 bg-slate-900 accent-amber-400"
          />
          <span>ใช้คำขึ้นต้น/ลงท้ายแนะนำด้วย</span>
        </label>
      </div>

      {/* Template Cards List */}
      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {filteredTemplates.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            ไม่พบคำอวยพรที่ตรงกับคำค้นหา
          </p>
        ) : (
          filteredTemplates.map((tpl) => {
            const rawBody = replaceYearTokens(tpl.body, yearFormat);
            const previewBody = replaceRecipientToken(rawBody, recipientName);
            const isActive = currentMessage.trim() === rawBody.trim();
            const categoryLabel =
              GREETING_CATEGORIES.find((c) => c.id === tpl.category)?.shortLabel ?? '';

            return (
              <div
                key={tpl.id}
                className={`rounded-xl border p-3 transition ${
                  isActive
                    ? 'border-amber-300/60 bg-amber-400/[0.08]'
                    : 'border-white/10 bg-slate-950/45 hover:border-amber-200/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-amber-200/90">
                      {categoryLabel}
                    </span>
                    <h4 className="mt-1 text-xs font-semibold text-slate-100">{tpl.title}</h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => onApplyTemplate(tpl, applySalutationClosing)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      isActive
                        ? 'bg-amber-300 text-slate-950'
                        : 'border border-amber-300/35 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20'
                    }`}
                  >
                    {isActive && <Check className="h-3 w-3" />}
                    <span>{isActive ? 'กำลังใช้' : 'เลือกใช้'}</span>
                  </button>
                </div>

                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-300">
                  {previewBody}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
