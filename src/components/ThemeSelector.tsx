import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { CARD_THEMES } from '../lib/flex/themes';
import type { ThemeId } from '../types/card';

export interface ThemeSelectorProps {
  selectedThemeId: ThemeId;
  onSelectTheme: (themeId: ThemeId) => void;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  selectedThemeId,
  onSelectTheme,
}) => {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-serif-thai text-base font-semibold text-amber-100">
            เลือกแบบการ์ด (มีครบทั้งแบบใหม่และแบบเดิม)
          </h3>
          <p className="text-xs text-slate-400">
            เลื่อนเลือกได้ทั้ง {CARD_THEMES.length} แบบ — ทุกแบบพิมพ์ชื่อผู้รับและคำอวยพรเองได้ทั้งหมด
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/20 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
          <Sparkles className="h-3 w-3" />
          {CARD_THEMES.length} แบบ
        </span>
      </div>

      {/* Horizontal swipe carousel on mobile, compact 3-col grid on desktop */}
      <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
        {CARD_THEMES.map((theme) => {
          const isSelected = theme.id === selectedThemeId;
          const isPortrait =
            theme.id.startsWith('royal-') ||
            theme.id.startsWith('formal-') ||
            theme.id.startsWith('portrait-') ||
            theme.id.startsWith('seamless-') ||
            theme.id.startsWith('theme-');
          const badgeLabel =
            theme.id === 'royal-ivory-arch-animated'
              ? '✨ เคลื่อนไหว'
              : theme.id.startsWith('royal-')
                ? 'ลายไทยทองคำ'
            : theme.id.startsWith('formal-')
              ? 'ผู้ใหญ่ • เรียบหรู'
              : theme.id === 'theme-police'
                ? 'ธีมตำรวจ'
                : theme.id === 'theme-golfer'
                  ? 'นักกอล์ฟ'
                  : theme.id === 'theme-adventurer'
                    ? 'นักผจญภัย'
                    : theme.id.startsWith('seamless-')
                      ? 'ไร้รอยต่อ'
                      : 'ภาพผู้ส่ง';
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => onSelectTheme(theme.id)}
              aria-pressed={isSelected}
              className={`group relative w-44 shrink-0 snap-start overflow-hidden rounded-2xl border text-left transition-all duration-200 sm:w-auto ${
                isSelected
                  ? 'border-amber-300/85 bg-amber-400/[0.1] shadow-[0_0_0_1px_rgba(252,211,77,0.35),0_8px_22px_rgba(0,0,0,0.35)]'
                  : 'border-white/10 bg-[#0D1425]/80 hover:border-amber-200/35 hover:bg-[#121B31]'
              }`}
            >
              {/* Artwork Preview Strip */}
              <div className="relative h-20 w-full overflow-hidden bg-slate-900">
                <img
                  src={theme.assetPath}
                  alt={theme.nameEn}
                  loading="lazy"
                  className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                    isPortrait ? 'object-[50%_18%]' : 'object-center'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1425] via-[#0D1425]/25 to-transparent" />

                {isPortrait && (
                  <span className="absolute left-2 top-2 rounded-full border border-amber-300/40 bg-slate-950/80 px-2 py-0.5 text-[9px] font-semibold text-amber-200 backdrop-blur-sm">
                    {badgeLabel}
                  </span>
                )}

                {/* Swatch Dots */}
                <div className="absolute bottom-1.5 left-2 flex items-center gap-1">
                  {theme.swatchColors.map((hex, i) => (
                    <span
                      key={i}
                      className="h-3 w-3 rounded-full border border-white/40 shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                {isSelected && (
                  <span className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-md">
                    <Check className="h-3 w-3 stroke-[2.75]" />
                  </span>
                )}
              </div>

              <div className="p-2.5">
                <div className="line-clamp-1 font-serif-thai text-xs font-semibold text-slate-100">
                  {theme.nameTh}
                </div>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-amber-200/75">
                  {theme.layoutStyleLabel}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
