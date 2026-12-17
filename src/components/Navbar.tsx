"use client";

import { History, Moon, ShieldCheck, Sun } from "lucide-react";

interface NavbarProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  historyCount: number;
  onOpenHistory: () => void;
}

export function Navbar({
  darkMode,
  onToggleTheme,
  historyCount,
  onOpenHistory,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b192c]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0b192c] via-[#16325b] to-emerald-700 text-amber-400 shadow-md shadow-emerald-950/20 ring-1 ring-amber-400/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight text-[#0b192c] dark:text-white sm:text-lg">
                فاحص الديوانة المغربية
              </h1>
              <span className="hidden rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300 sm:inline-block">
                ADII • CDII
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              مساعدك الذكي قبل الاستيراد والشراء من الخارج
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-500/50 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-emerald-500/50 dark:hover:bg-slate-800 sm:text-sm"
          >
            <History className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">السجل المحفوظ</span>
            {historyCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[11px] font-bold text-white">
                {historyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? "تفعيل الوضع النهاري" : "تفعيل الوضع الليلي"}
            title={darkMode ? "الوضع النهاري" : "الوضع الليلي"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-100/80 text-slate-700 transition hover:border-amber-500/50 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-amber-300 dark:hover:border-amber-400/50"
          >
            {darkMode ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
