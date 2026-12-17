"use client";

import {
  Clock,
  PackageSearch,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Trash2,
  X,
} from "lucide-react";
import { RiskStatus, SavedCheck } from "@/types/customs";

interface HistorySidebarProps {
  open: boolean;
  onClose: () => void;
  items: SavedCheck[];
  activeId?: string | null;
  onSelect: (item: SavedCheck) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

const STATUS_DOT: Record<RiskStatus, { bg: string; Icon: typeof ShieldCheck }> =
  {
    safe: {
      bg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
      Icon: ShieldCheck,
    },
    restricted: {
      bg: "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
      Icon: ShieldAlert,
    },
    prohibited: {
      bg: "bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300",
      Icon: ShieldX,
    },
  };

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("ar-MA", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistorySidebar({
  open,
  onClose,
  items,
  activeId,
  onSelect,
  onDelete,
  onClearAll,
}: HistorySidebarProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer (left side in RTL feels natural for slide-over) */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0b192c]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-extrabold text-[#0b192c] dark:text-white">
              سجل الفحوصات السابقة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              محفوظة محلياً على جهازك ({items.length})
            </p>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                مسح الكل
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <PackageSearch className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                لا توجد فحوصات محفوظة بعد
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                بمجرد فحص أي منتج، سيتم حفظ النتيجة تلقائياً هنا للرجوع إليها في أي وقت.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const { bg, Icon } = STATUS_DOT[item.result.status];
                const isActive = activeId === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className={`group relative flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${
                      isActive
                        ? "border-emerald-500 bg-emerald-50/50 dark:border-emerald-500/70 dark:bg-emerald-950/25"
                        : "border-slate-200 bg-slate-50/60 hover:border-emerald-400/60 hover:bg-white dark:border-slate-800 dark:bg-[#112642]/40 dark:hover:bg-[#112642]"
                    }`}
                  >
                    {item.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbnail}
                        alt={item.result.productName}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                      />
                    ) : (
                      <div
                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${bg}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${bg}`}
                        >
                          <Icon className="h-3 w-3" />
                          {item.result.statusLabel}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(item.id);
                          }}
                          aria-label="حذف من السجل"
                          className="rounded-lg p-1 text-slate-400 opacity-70 transition hover:bg-red-100 hover:text-red-600 hover:opacity-100 dark:hover:bg-red-950/60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <h4 className="mt-1 truncate text-sm font-bold text-[#0b192c] dark:text-white">
                        {item.result.productName}
                      </h4>

                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span dir="ltr" className="font-mono font-semibold">
                          SH: {item.result.hsCode}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
