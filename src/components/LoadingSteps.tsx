"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, ShieldAlert } from "lucide-react";

const PROGRESS_STEPS = [
  "جاري تحليل الصورة والتعرف على تفاصيل المنتج...",
  "مراجعة قوانين الجمارك المغربية ADII ومدونة CDII...",
  "فحص متطلبات التراخيص (ONSSA، ANRT، COC، الصحة، الداخلية)...",
  "حساب الرسوم الجمركية والضرائب التقديرية (DI + TVA + TPI)...",
  "إعداد النصائح العملية لتفادي الحجز الجمركي...",
];

export function LoadingSteps() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) =>
        prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-lg shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0b192c]">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-md">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-[#0b192c] dark:text-white">
            جاري فحص المنتج جمركياً...
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            يتم التحليل بواسطة خبير افتراضي في قوانين الديوانة المغربية
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {PROGRESS_STEPS.map((label, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={label}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition-all duration-300 ${
                isCurrent
                  ? "border-emerald-500/50 bg-emerald-50/70 font-bold text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200"
                  : isDone
                    ? "border-slate-200/60 bg-slate-50/60 text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400"
                    : "border-transparent bg-transparent text-slate-400 dark:text-slate-600"
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : isCurrent ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-500" />
              ) : (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-slate-300 dark:bg-slate-700" />
              )}
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-2 rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>
          قد يستغرق تحليل الصور بالذكاء الاصطناعي بين 5 إلى 15 ثانية حسب ضغط الخدمة.
        </span>
      </div>
    </div>
  );
}
