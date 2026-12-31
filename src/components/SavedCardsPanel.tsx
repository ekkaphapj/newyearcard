import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  CopyPlus,
  FolderHeart,
  Heart,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { getThemeDefinition } from '../lib/flex/themes';
import type { SavedCardRecord } from '../types/card';

export interface SavedCardsPanelProps {
  records: SavedCardRecord[];
  activeRecordId: string | null;
  currentRecipientLabel: string;
  onSaveAsNew: (label?: string, asFavorite?: boolean) => void;
  onUpdateActive: () => void;
  onLoadRecord: (record: SavedCardRecord) => void;
  onDuplicateRecord: (record: SavedCardRecord) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteRecord: (id: string) => void;
  onStartNewRecipientCard: () => void;
}

export const SavedCardsPanel: React.FC<SavedCardsPanelProps> = ({
  records,
  activeRecordId,
  currentRecipientLabel,
  onSaveAsNew,
  onUpdateActive,
  onLoadRecord,
  onDuplicateRecord,
  onToggleFavorite,
  onDeleteRecord,
  onStartNewRecipientCard,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');
  const [customLabel, setCustomLabel] = useState('');

  const favoriteCount = useMemo(
    () => records.filter((item) => item.isFavorite).length,
    [records],
  );

  const visibleRecords = useMemo(() => {
    if (filterMode === 'favorites') {
      return records.filter((item) => item.isFavorite);
    }
    return records;
  }, [records, filterMode]);

  const handleSaveNew = (asFavorite = false) => {
    onSaveAsNew(customLabel.trim() || undefined, asFavorite);
    setCustomLabel('');
  };

  return (
    <div className="space-y-4 rounded-2xl border border-amber-200/15 bg-[#0D1425]/90 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderHeart className="h-4 w-4 text-amber-300" />
          <div>
            <h3 className="font-serif-thai text-base font-semibold text-amber-100">
              การ์ดผู้รับและการ์ดโปรดในเครื่อง
            </h3>
            <p className="text-xs text-slate-400">
              จัดเก็บเฉพาะในอุปกรณ์ของคุณ (LocalStorage) ไม่ส่งข้อมูลผู้รับขึ้นเซิร์ฟเวอร์
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewRecipientCard}
          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-400/25"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>สร้างการ์ดให้ผู้รับคนใหม่</span>
        </button>
      </div>

      {/* Save Current Card Controls */}
      <div className="rounded-xl border border-white/10 bg-slate-950/55 p-3">
        <label htmlFor="saved-card-label" className="block text-[11px] font-medium text-slate-300">
          ชื่อบันทึกการ์ดใบนี้ (ไม่บังคับ — หากเว้นว่างจะใช้ชื่อผู้รับ)
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="saved-card-label"
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder={currentRecipientLabel || 'เช่น ท่าน ผบก. / อาจารย์สมชาย'}
            className="flex-1 rounded-xl border border-white/10 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleSaveNew(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-200"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>บันทึกเป็นการ์ดใหม่</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveNew(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25"
            >
              <Heart className="h-3.5 w-3.5" />
              <span>บันทึกเป็นโปรด</span>
            </button>
            {activeRecordId && (
              <button
                type="button"
                onClick={onUpdateActive}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>อัปเดตใบที่เลือก</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
            filterMode === 'all'
              ? 'bg-amber-300 text-slate-950'
              : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
          }`}
        >
          ทั้งหมด ({records.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('favorites')}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition ${
            filterMode === 'favorites'
              ? 'bg-rose-400 text-slate-950'
              : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
          }`}
        >
          <Heart className="h-3 w-3" />
          <span>การ์ดโปรด ({favoriteCount})</span>
        </button>
      </div>

      {/* Saved List */}
      {visibleRecords.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 py-8 text-center">
          <p className="text-xs font-medium text-slate-300">
            {filterMode === 'favorites'
              ? 'ยังไม่มีการ์ดโปรดที่บันทึกไว้'
              : 'ยังไม่มีการ์ดผู้รับที่บันทึกไว้ในเครื่อง'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            บันทึกการ์ดเพื่อสลับส่งให้ผู้รับหลายคนได้อย่างรวดเร็วโดยไม่ต้องพิมพ์ซ้ำ
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleRecords.map((record) => {
            const theme = getThemeDefinition(record.card.themeId);
            const isSelected = record.id === activeRecordId;

            return (
              <div
                key={record.id}
                className={`rounded-xl border p-3 transition ${
                  isSelected
                    ? 'border-amber-300/65 bg-amber-400/[0.08]'
                    : 'border-white/10 bg-slate-950/50 hover:border-amber-200/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: theme.swatchColors[0] }}
                      />
                      <span className="truncate text-xs font-semibold text-slate-100">
                        {record.label}
                      </span>
                      <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-amber-200/85">
                        {theme.nameTh}
                      </span>
                      {record.sentCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          <Send className="h-2.5 w-2.5" />
                          ส่งแล้ว {record.sentCount}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11px] text-slate-400">
                      {record.card.recipientName
                        ? `${record.card.salutation} ${record.card.recipientName}`
                        : 'ไม่ระบุชื่อผู้รับ'}{' '}
                      • {record.card.message}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(record.id)}
                      aria-label={record.isFavorite ? 'นำออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
                      className={`rounded-lg p-1.5 transition ${
                        record.isFavorite
                          ? 'text-rose-400 hover:bg-rose-500/15'
                          : 'text-slate-400 hover:bg-white/10 hover:text-rose-300'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${record.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateRecord(record)}
                      aria-label="ทำสำเนาการ์ด"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-amber-200"
                    >
                      <CopyPlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(record.id)}
                      aria-label="ลบการ์ดที่บันทึก"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">
                    อัปเดตเมื่อ {new Date(record.updatedAt).toLocaleString('th-TH')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onLoadRecord(record)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      isSelected
                        ? 'bg-amber-300 text-slate-950'
                        : 'border border-amber-300/35 bg-amber-400/10 text-amber-100 hover:bg-amber-400/20'
                    }`}
                  >
                    {isSelected ? 'กำลังแก้ไขใบนี้' : 'เปิดใช้งานการ์ดนี้'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
