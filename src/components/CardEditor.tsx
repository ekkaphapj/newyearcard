import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Eraser,
  Image as ImageIcon,
  Link2,
  Maximize2,
  MessageSquareHeart,
  RotateCcw,
  Shuffle,
  User,
  UserCheck,
} from 'lucide-react';
import {
  CLOSING_PRESETS,
  SALUTATION_PRESETS,
  YEAR_OPTIONS,
} from '../constants/defaults';
import { validateHttpsUrl } from '../lib/flex/sanitizer';
import type {
  GreetingCardData,
  GreetingTemplate,
  ImageMode,
  ThemeId,
  YearFormat,
} from '../types/card';
import { TemplatePicker } from './TemplatePicker';
import { ThemeSelector } from './ThemeSelector';

export interface CardEditorProps {
  card: GreetingCardData;
  onChangeCard: (patch: Partial<GreetingCardData>) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onChangeYearFormat: (yearFormat: YearFormat) => void;
  onApplyTemplate: (template: GreetingTemplate, applyRecommendations: boolean) => void;
  onRandomTemplate: () => void;
  onResetCard: () => void;
}

export const CardEditor: React.FC<CardEditorProps> = ({
  card,
  onChangeCard,
  onSelectTheme,
  onChangeYearFormat,
  onApplyTemplate,
  onRandomTemplate,
  onResetCard,
}) => {
  const [showTemplates, setShowTemplates] = useState(false);

  const customImageValidation =
    card.imageMode === 'custom' && card.customImageUrl.trim().length > 0
      ? validateHttpsUrl(card.customImageUrl)
      : null;

  const actionUrlValidation =
    card.showActionButton && card.actionButtonUrl.trim().length > 0
      ? validateHttpsUrl(card.actionButtonUrl)
      : null;

  return (
    <div className="space-y-6">
      {/* Section 1: Theme & Year Format */}
      <section className="space-y-5 rounded-2xl border border-amber-200/15 bg-[#0D1425]/90 p-4 sm:p-5">
        <ThemeSelector selectedThemeId={card.themeId} onSelectTheme={onSelectTheme} />

        <div className="grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-amber-300" />
              <h3 className="font-serif-thai text-sm font-semibold text-amber-100">
                รูปแบบการแสดงปีบนการ์ด
              </h3>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {YEAR_OPTIONS.map((opt) => {
                const active = card.yearFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeYearFormat(opt.value)}
                    aria-pressed={active}
                    className={`rounded-xl border px-2 py-2.5 text-center transition ${
                      active
                        ? 'border-amber-300 bg-amber-400/15 text-amber-100 shadow-sm'
                        : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-amber-200/30'
                    }`}
                  >
                    <div className="font-serif-thai text-base font-bold">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">{opt.caption}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <Maximize2 className="h-4 w-4 text-amber-300" />
              <h3 className="font-serif-thai text-sm font-semibold text-amber-100">
                ขนาดการ์ดในห้องแชท LINE
              </h3>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeCard({ bubbleSize: 'giga' })}
                aria-pressed={card.bubbleSize === 'giga'}
                className={`rounded-xl border px-3 py-2.5 text-center transition ${
                  card.bubbleSize === 'giga'
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100 shadow-sm'
                    : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-amber-200/30'
                }`}
              >
                <div className="text-sm font-bold">เต็มจอพิเศษ (Giga)</div>
                <div className="mt-0.5 text-[10px] text-slate-400">กว้างเต็มหน้าจอ LINE</div>
              </button>
              <button
                type="button"
                onClick={() => onChangeCard({ bubbleSize: 'mega' })}
                aria-pressed={card.bubbleSize === 'mega'}
                className={`rounded-xl border px-3 py-2.5 text-center transition ${
                  card.bubbleSize === 'mega'
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100 shadow-sm'
                    : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-amber-200/30'
                }`}
              >
                <div className="text-sm font-bold">มาตรฐาน (Mega)</div>
                <div className="mt-0.5 text-[10px] text-slate-400">ขนาดกระชับพอดีตา</div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Recipient Information */}
      <section className="space-y-4 rounded-2xl border border-amber-200/15 bg-[#0D1425]/90 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-amber-300" />
            <h3 className="font-serif-thai text-base font-semibold text-amber-100">
              ข้อมูลผู้รับการ์ด
            </h3>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={card.showRecipient}
              onChange={(e) => onChangeCard({ showRecipient: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-slate-900 accent-amber-400"
            />
            <span>แสดงชื่อผู้รับ</span>
          </label>
        </div>

        <div className={card.showRecipient ? 'space-y-3' : 'space-y-3 opacity-50'}>
          <div>
            <label
              htmlFor="salutation-input"
              className="block text-xs font-medium text-slate-300"
            >
              คำขึ้นต้น
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SALUTATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={!card.showRecipient}
                  onClick={() => onChangeCard({ salutation: preset })}
                  className={`rounded-lg px-2.5 py-1 text-xs transition ${
                    card.salutation === preset
                      ? 'bg-amber-300 font-semibold text-slate-950'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="salutation-input"
              type="text"
              disabled={!card.showRecipient}
              value={card.salutation}
              onChange={(e) => onChangeCard({ salutation: e.target.value })}
              placeholder="เช่น กราบเรียน, เรียน, แด่"
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label
              htmlFor="recipient-name-input"
              className="block text-xs font-medium text-slate-300"
            >
              ชื่อผู้รับ (ไม่บังคับ — หากเว้นว่างจะซ่อนบรรทัดผู้รับอัตโนมัติ)
            </label>
            <input
              id="recipient-name-input"
              type="text"
              disabled={!card.showRecipient}
              value={card.recipientName}
              onChange={(e) => onChangeCard({ recipientName: e.target.value })}
              placeholder="เช่น พล.ต.ท.สมชาย ใจดี หรือ ท่านอาจารย์..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </section>

      {/* Section 3: Card Title, Greeting Message & Templates */}
      <section className="space-y-4 rounded-2xl border border-amber-200/15 bg-[#0D1425]/90 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <MessageSquareHeart className="h-4 w-4 text-amber-300" />
          <h3 className="font-serif-thai text-base font-semibold text-amber-100">
            หัวข้อและข้อความอวยพร
          </h3>
        </div>

        <div>
          <label htmlFor="card-title-input" className="block text-xs font-medium text-slate-300">
            หัวข้อการ์ด
          </label>
          <input
            id="card-title-input"
            type="text"
            value={card.cardTitle}
            onChange={(e) => onChangeCard({ cardTitle: e.target.value })}
            placeholder="สวัสดีปีใหม่ ๒๕๗๐"
            className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="greeting-message-input" className="text-xs font-medium text-slate-300">
              ข้อความอวยพร (พิมพ์ข้อความเองได้อิสระ รองรับหลายบรรทัด)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeCard({ message: '' })}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300 transition hover:border-amber-300/40 hover:text-amber-200"
              >
                <Eraser className="h-3 w-3" />
                <span>ล้างเพื่อพิมพ์เอง</span>
              </button>
              <span className="text-[11px] text-slate-400">{card.message.length}/1,200</span>
            </div>
          </div>
          <textarea
            id="greeting-message-input"
            rows={5}
            maxLength={1200}
            value={card.message}
            onChange={(e) => onChangeCard({ message: e.target.value })}
            placeholder="พิมพ์คำอวยพรปีใหม่ของคุณเองที่นี่ได้เลย หรือกดปุ่มด้านล่างเพื่อเลือกจากคลังคำอวยพร..."
            className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowTemplates((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-amber-400/20"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{showTemplates ? 'ซ่อนคลังคำอวยพร' : 'เลือกจากคลังคำอวยพรสำเร็จรูป (25 แบบ)'}</span>
            {showTemplates ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onRandomTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/35 hover:bg-white/[0.08]"
          >
            <Shuffle className="h-3.5 w-3.5 text-amber-300" />
            <span>สุ่มคำอวยพร</span>
          </button>
        </div>

        {showTemplates && (
          <TemplatePicker
            yearFormat={card.yearFormat}
            recipientName={card.recipientName}
            currentMessage={card.message}
            onApplyTemplate={onApplyTemplate}
            onRandomTemplate={onRandomTemplate}
          />
        )}
      </section>

      {/* Section 4: Sender Information */}
      <section className="space-y-4 rounded-2xl border border-amber-200/15 bg-[#0D1425]/90 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-amber-300" />
            <h3 className="font-serif-thai text-base font-semibold text-amber-100">
              คำลงท้ายและข้อมูลผู้ส่ง
            </h3>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={card.showSender}
              onChange={(e) => onChangeCard({ showSender: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-slate-900 accent-amber-400"
            />
            <span>แสดงชื่อผู้ส่ง</span>
          </label>
        </div>

        <div>
          <label htmlFor="closing-text-input" className="block text-xs font-medium text-slate-300">
            คำลงท้าย
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CLOSING_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeCard({ closingText: preset })}
                className={`rounded-lg px-2.5 py-1 text-[11px] transition ${
                  card.closingText === preset
                    ? 'bg-amber-300 font-semibold text-slate-950'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            id="closing-text-input"
            type="text"
            value={card.closingText}
            onChange={(e) => onChangeCard({ closingText: e.target.value })}
            placeholder="ด้วยความเคารพและปรารถนาดี"
            className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
          />
        </div>

        <div className={card.showSender ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3 opacity-50 sm:grid-cols-2'}>
          <div>
            <label htmlFor="sender-name-input" className="block text-xs font-medium text-slate-300">
              ชื่อผู้ส่ง
            </label>
            <input
              id="sender-name-input"
              type="text"
              disabled={!card.showSender}
              value={card.senderName}
              onChange={(e) => onChangeCard({ senderName: e.target.value })}
              placeholder="พ.ต.ท.ดร.เอกภาพ จุลโนนยาง (เอก)"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none disabled:cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="sender-title-input" className="block text-xs font-medium text-slate-300">
              ตำแหน่งผู้ส่ง (ไม่บังคับ)
            </label>
            <input
              id="sender-title-input"
              type="text"
              disabled={!card.showSender}
              value={card.senderTitle}
              onChange={(e) => onChangeCard({ senderTitle: e.target.value })}
              placeholder="เช่น ตำแหน่ง / สังกัด / หน่วยงาน"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none disabled:cursor-not-allowed"
            />
          </div>
        </div>
      </section>

      {/* Section 5: Visual Artwork & Optional Footer Action Button */}
      <section className="space-y-4 rounded-2xl border border-amber-200/15 bg-[#0D1425]/90 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-amber-300" />
          <h3 className="font-serif-thai text-base font-semibold text-amber-100">
            รูปภาพประกอบและปุ่มลิงก์ (ไม่บังคับ)
          </h3>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-300">รูปแบบภาพ Hero บนการ์ด</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                { value: 'theme', label: 'ภาพประจำธีม' },
                { value: 'custom', label: 'ระบุ URL เอง' },
                { value: 'none', label: 'ไม่แสดงรูปภาพ' },
              ] as { value: ImageMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeCard({ imageMode: opt.value })}
                aria-pressed={card.imageMode === opt.value}
                className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  card.imageMode === opt.value
                    ? 'border-amber-300 bg-amber-400/15 text-amber-100'
                    : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-amber-200/30'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {card.imageMode === 'custom' && (
            <div className="mt-3">
              <label
                htmlFor="custom-image-url-input"
                className="block text-xs font-medium text-slate-300"
              >
                URL รูปภาพประกอบ (ต้องเป็น HTTPS สาธารณะ ไม่รองรับ Base64 หรือ Blob)
              </label>
              <input
                id="custom-image-url-input"
                type="url"
                value={card.customImageUrl}
                onChange={(e) => onChangeCard({ customImageUrl: e.target.value })}
                placeholder="https://example.com/newyear-2027.jpg"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
              />
              {customImageValidation && !customImageValidation.valid && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{customImageValidation.reason}</span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Optional URI Action Button */}
        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-medium text-slate-200">
                เพิ่มปุ่มลิงก์ท้ายการ์ด (LINE URI Action)
              </span>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={card.showActionButton}
                onChange={(e) => onChangeCard({ showActionButton: e.target.checked })}
                className="h-4 w-4 rounded border-white/20 bg-slate-900 accent-amber-400"
              />
              <span>เปิดใช้งาน</span>
            </label>
          </div>

          {card.showActionButton && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="action-label-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  ข้อความบนปุ่ม (สูงสุด 40 ตัวอักษร)
                </label>
                <input
                  id="action-label-input"
                  type="text"
                  maxLength={40}
                  value={card.actionButtonLabel}
                  onChange={(e) => onChangeCard({ actionButtonLabel: e.target.value })}
                  placeholder="สร้างการ์ดส่งต่อ"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-sm text-slate-100 focus:border-amber-300/60 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="action-url-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  ลิงก์ปลายทาง (HTTPS)
                </label>
                <input
                  id="action-url-input"
                  type="url"
                  value={card.actionButtonUrl}
                  onChange={(e) => onChangeCard({ actionButtonUrl: e.target.value })}
                  placeholder="https://your-site.pages.dev"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950/60 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                />
                {actionUrlValidation && !actionUrlValidation.valid && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-300">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{actionUrlValidation.reason}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Reset Action */}
        <div className="flex items-center justify-end border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onResetCard}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>รีเซ็ตการ์ดเป็นค่าเริ่มต้น</span>
          </button>
        </div>
      </section>
    </div>
  );
};
