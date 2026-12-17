"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Barcode,
  Briefcase,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  FileDown,
  Info,
  Lightbulb,
  Package,
  Plane,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  ShoppingBag,
} from "lucide-react";
import {
  calculateLandedCost,
  extractRatePercent,
  formatMad,
} from "@/lib/cost-calculator";
import { PrintableDevis } from "@/components/PrintableDevis";
import {
  Currency,
  CustomsAnalysisResult,
  PermitCheck,
  RiskStatus,
  SavedCheckInputSummary,
} from "@/types/customs";

interface AnalysisDashboardProps {
  result: CustomsAnalysisResult;
  inputSummary?: SavedCheckInputSummary;
  thumbnail?: string | null;
  referenceNumber?: string;
  onNewCheck?: () => void;
}

const STATUS_STYLES: Record<
  RiskStatus,
  {
    wrapper: string;
    badge: string;
    iconBg: string;
    Icon: typeof ShieldCheck;
  }
> = {
  safe: {
    wrapper:
      "border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 dark:border-emerald-700/60 dark:from-emerald-950/50 dark:via-[#0b192c] dark:to-emerald-950/20",
    badge:
      "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30 dark:bg-emerald-500 dark:text-slate-950",
    iconBg:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
    Icon: ShieldCheck,
  },
  restricted: {
    wrapper:
      "border-amber-300/90 bg-gradient-to-br from-amber-50 via-white to-amber-50/40 dark:border-amber-600/60 dark:from-amber-950/40 dark:via-[#0b192c] dark:to-amber-950/20",
    badge:
      "bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/30 dark:bg-amber-400 dark:text-slate-950",
    iconBg:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300",
    Icon: ShieldAlert,
  },
  prohibited: {
    wrapper:
      "border-red-300/90 bg-gradient-to-br from-red-50 via-white to-red-50/40 dark:border-red-700/60 dark:from-red-950/50 dark:via-[#0b192c] dark:to-red-950/20",
    badge:
      "bg-red-600 text-white shadow-sm shadow-red-600/30 dark:bg-red-500 dark:text-white",
    iconBg: "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300",
    Icon: ShieldX,
  },
};

function getPermitBadge(status: PermitCheck["status"]) {
  if (status === "required") {
    return {
      label: "مطلوب إجبارياً",
      className:
        "bg-red-100 text-red-800 ring-1 ring-red-300 dark:bg-red-950/70 dark:text-red-300 dark:ring-red-800",
    };
  }
  if (status === "conditional") {
    return {
      label: "مشروط / حسب الكمية",
      className:
        "bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800",
    };
  }
  return {
    label: "غير مطلوب غالباً",
    className:
      "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800",
  };
}

export function AnalysisDashboard({
  result,
  inputSummary,
  thumbnail,
  referenceNumber,
  onNewCheck,
}: AnalysisDashboardProps) {
  const [copiedHs, setCopiedHs] = useState(false);

  // Interactive calculator state initialized from form / saved check
  const [calcQty, setCalcQty] = useState<string>(
    inputSummary?.quantity ? String(inputSummary.quantity) : "1"
  );
  const [calcUnitPrice, setCalcUnitPrice] = useState<string>(
    inputSummary?.unitPrice ? String(inputSummary.unitPrice) : ""
  );
  const [calcCurrency, setCalcCurrency] = useState<Currency>(
    inputSummary?.currency || "MAD"
  );
  const [calcShipping, setCalcShipping] = useState<string>(
    inputSummary?.shippingCost ? String(inputSummary.shippingCost) : ""
  );
  const [calcShippingCurrency, setCalcShippingCurrency] = useState<Currency>(
    inputSummary?.shippingCurrency || inputSummary?.currency || "MAD"
  );
  const [usdToMadRate, setUsdToMadRate] = useState<string>("10.00");

  const statusConfig = STATUS_STYLES[result.status];
  const StatusIcon = statusConfig.Icon;

  const diRatePercent = extractRatePercent(
    result.taxes.diRatePercent,
    result.taxes.droitImportation,
    2.5
  );
  const tvaRatePercent = extractRatePercent(
    result.taxes.tvaRatePercent,
    result.taxes.tva,
    20
  );
  const tpiRatePercent = extractRatePercent(
    result.taxes.tpiRatePercent,
    result.taxes.taxeParafiscale,
    0.25
  );

  const parsedUsdRate = useMemo(() => {
    const n = parseFloat(usdToMadRate);
    return Number.isFinite(n) && n > 0 ? n : 10;
  }, [usdToMadRate]);

  const breakdown = useMemo(
    () =>
      calculateLandedCost({
        quantity: parseFloat(calcQty) || 1,
        unitPrice: parseFloat(calcUnitPrice) || 0,
        currency: calcCurrency,
        shippingCost: parseFloat(calcShipping) || 0,
        shippingCurrency: calcShippingCurrency,
        usdToMadRate: parsedUsdRate,
        diRatePercent,
        tpiRatePercent,
        tvaRatePercent,
      }),
    [
      calcQty,
      calcUnitPrice,
      calcCurrency,
      calcShipping,
      calcShippingCurrency,
      parsedUsdRate,
      diRatePercent,
      tpiRatePercent,
      tvaRatePercent,
    ]
  );

  const resolvedRef = useMemo(() => {
    if (referenceNumber) return referenceNumber;
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}${String(now.getDate()).padStart(2, "0")}`;
    return `DEV-ADII-${ymd}`;
  }, [referenceNumber]);

  const copyHsCode = async () => {
    try {
      await navigator.clipboard.writeText(result.hsCode);
      setCopiedHs(true);
      setTimeout(() => setCopiedHs(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handlePrintDevis = () => {
    window.print();
  };

  return (
    <>
      {/* Printable A4 Devis (only visible when printing / saving as PDF) */}
      <PrintableDevis
        result={result}
        breakdown={breakdown}
        thumbnail={thumbnail}
        productDescription={inputSummary?.productDescription}
        importContext={inputSummary?.importContext}
        referenceNumber={resolvedRef}
        usdToMadRate={parsedUsdRate}
      />

      {/* Interactive Web Dashboard (hidden during print) */}
      <div className="space-y-5 print:hidden">
        {/* 1. Status Verdict Banner */}
        <section
          className={`rounded-3xl border p-5 shadow-lg shadow-slate-900/5 sm:p-6 ${statusConfig.wrapper}`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${statusConfig.iconBg}`}
              >
                <StatusIcon className="h-8 w-8" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-extrabold sm:text-sm ${statusConfig.badge}`}
                  >
                    {result.statusLabel}
                  </span>
                  <span className="rounded-full bg-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {result.productCategory}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-[#0b192c] dark:text-white sm:text-xl">
                  {result.productName}
                </h2>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {result.summary}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">
              <button
                type="button"
                onClick={handlePrintDevis}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-[#0b192c] to-[#16325b] px-3.5 py-2 text-xs font-extrabold text-amber-300 shadow-md shadow-slate-900/15 ring-1 ring-amber-400/30 transition hover:from-[#112642] hover:to-[#1d4276]"
              >
                <FileDown className="h-4 w-4" />
                <span>تحميل Devis (PDF)</span>
              </button>

              {onNewCheck && (
                <button
                  type="button"
                  onClick={onNewCheck}
                  className="rounded-xl border border-slate-300 bg-white/90 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-emerald-400"
                >
                  فحص منتج جديد
                </button>
              )}
            </div>
          </div>

          {result.seizureRiskWarning && (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-300 bg-red-100/80 p-3.5 text-sm text-red-900 dark:border-red-800/80 dark:bg-red-950/60 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
              <div>
                <p className="font-extrabold">
                  تحذير من خطر الحجز (Risque de saisie):
                </p>
                <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                  {result.seizureRiskWarning}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* 2. Product Identification & HS Code */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0b192c] sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0b192c] text-amber-400 dark:bg-[#16325b]">
              <Barcode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0b192c] dark:text-white">
                التعريف بالمنتج والبند الجمركي (Code SH)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                التصنيف الجمركي التقديري حسب التعريفة المغربية ADII
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-[#112642]/50">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  البند الجمركي المقدر (Code SH / HS Code)
                </span>
                <button
                  type="button"
                  onClick={() => void copyHsCode()}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                >
                  {copiedHs ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      تم النسخ
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      نسخ
                    </>
                  )}
                </button>
              </div>
              <p
                dir="ltr"
                className="mt-2 inline-block rounded-xl bg-[#0b192c] px-3.5 py-1.5 font-mono text-base font-bold tracking-wider text-amber-400 dark:bg-[#060f1d]"
              >
                {result.hsCode}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {result.hsCodeDescription}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-[#112642]/50">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                <Package className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>التوصيف التجاري والفئة</span>
              </div>
              <p className="mt-2 text-sm font-bold text-[#0b192c] dark:text-white">
                {result.productName}
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                الفئة الجمركية:{" "}
                <strong className="font-bold">{result.productCategory}</strong>
              </p>
            </div>
          </div>
        </section>

        {/* 3. Detailed Financial Cost Calculator (حاسبة التكلفة النهائية بالدرهم) */}
        <section className="rounded-3xl border border-emerald-200/80 bg-white p-5 shadow-sm dark:border-emerald-900/50 dark:bg-[#0b192c] sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#0b192c] dark:text-white">
                  حاسبة التكلفة النهائية بالدرهم (Landed Cost Calculator)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  احسب تكلفة السلعة واصلة للمغرب وثمن التكلفة للبياسة الواحدة مع مصاريف الديوانة
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePrintDevis}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>تصدير Devis PDF</span>
            </button>
          </div>

          {/* Live Editable Calculator Inputs */}
          <div className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-[#112642]/50 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                الكمية (القطع)
              </label>
              <input
                type="number"
                min="1"
                value={calcQty}
                onChange={(e) => setCalcQty(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b192c] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                ثمن الوحدة
              </label>
              <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#0b192c]">
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={calcUnitPrice}
                  onChange={(e) => setCalcUnitPrice(e.target.value)}
                  className="w-full bg-transparent px-2 py-1.5 text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                />
                <select
                  aria-label="عملة سعر الوحدة"
                  value={calcCurrency}
                  onChange={(e) => setCalcCurrency(e.target.value as Currency)}
                  className="border-r border-slate-200 bg-slate-100 px-1.5 text-[11px] font-extrabold text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
                >
                  <option value="MAD">MAD</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                تكلفة الشحن
              </label>
              <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#0b192c]">
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={calcShipping}
                  onChange={(e) => setCalcShipping(e.target.value)}
                  className="w-full bg-transparent px-2 py-1.5 text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                />
                <select
                  aria-label="عملة الشحن"
                  value={calcShippingCurrency}
                  onChange={(e) =>
                    setCalcShippingCurrency(e.target.value as Currency)
                  }
                  className="border-r border-slate-200 bg-slate-100 px-1.5 text-[11px] font-extrabold text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
                >
                  <option value="MAD">MAD</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                سعر الصرف (1 USD)
              </label>
              <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#0b192c]">
                <input
                  type="number"
                  min="1"
                  step="0.05"
                  value={usdToMadRate}
                  onChange={(e) => setUsdToMadRate(e.target.value)}
                  className="w-full bg-transparent px-2 py-1.5 text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                />
                <span className="border-r border-slate-200 bg-slate-100 px-2 py-1.5 text-[10px] font-extrabold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  MAD
                </span>
              </div>
            </div>
          </div>

          {/* Financial Breakdown Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-700 dark:bg-[#112642] dark:text-slate-200">
                  <th className="px-4 py-2.5 text-right font-extrabold">
                    البند المالي
                  </th>
                  <th className="px-3 py-2.5 text-center font-bold">
                    النسبة / القاعدة
                  </th>
                  <th className="px-4 py-2.5 text-left font-extrabold">
                    المبلغ بالدرهم (MAD)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                    ثمن السلعة الإجمالي (Valeur Marchandise)
                  </td>
                  <td className="px-3 py-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
                    {breakdown.quantity} قطعة
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-2.5 text-left font-mono font-bold text-slate-900 dark:text-white"
                  >
                    {formatMad(breakdown.productTotalMad)} MAD
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 font-semibold text-slate-800 dark:text-slate-200">
                    تكلفة الشحن والنقل (Fret & Transport)
                  </td>
                  <td className="px-3 py-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
                    شحن وتأمين
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-2.5 text-left font-mono font-bold text-slate-900 dark:text-white"
                  >
                    {formatMad(breakdown.shippingMad)} MAD
                  </td>
                </tr>

                <tr className="bg-slate-50/90 dark:bg-[#112642]/40">
                  <td className="px-4 py-2.5 font-extrabold text-[#0b192c] dark:text-white">
                    القيمة الجمركية (CIF = السلعة + الشحن)
                  </td>
                  <td className="px-3 py-2.5 text-center font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                    Base CIF
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-2.5 text-left font-mono font-extrabold text-[#0b192c] dark:text-white"
                  >
                    {formatMad(breakdown.cifMad)} MAD
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                    رسوم الاستيراد (Droit d&apos;Importation - DI)
                  </td>
                  <td
                    dir="ltr"
                    className="px-3 py-2.5 text-center font-mono text-xs font-bold text-slate-600 dark:text-slate-400"
                  >
                    {breakdown.diRatePercent}%
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-2.5 text-left font-mono font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {formatMad(breakdown.diMad)} MAD
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                    الضريبة شبه الجمركية (Taxe Parafiscale - TPI)
                  </td>
                  <td
                    dir="ltr"
                    className="px-3 py-2.5 text-center font-mono text-xs font-bold text-slate-600 dark:text-slate-400"
                  >
                    {breakdown.tpiRatePercent}%
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-2.5 text-left font-mono font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {formatMad(breakdown.tpiMad)} MAD
                  </td>
                </tr>

                <tr>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                    الضريبة على القيمة المضافة (TVA على CIF + DI + TPI)
                  </td>
                  <td
                    dir="ltr"
                    className="px-3 py-2.5 text-center font-mono text-xs font-bold text-slate-600 dark:text-slate-400"
                  >
                    {breakdown.tvaRatePercent}%
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-2.5 text-left font-mono font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {formatMad(breakdown.tvaMad)} MAD
                  </td>
                </tr>

                <tr className="bg-amber-50/90 dark:bg-amber-950/30">
                  <td className="px-4 py-3 font-extrabold text-amber-950 dark:text-amber-200">
                    مجموع مصاريف الديوانة التقديرية (Total Douane)
                  </td>
                  <td className="px-3 py-3 text-center text-xs font-bold text-amber-800 dark:text-amber-300">
                    DI + TPI + TVA
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-3 text-left font-mono font-extrabold text-amber-900 dark:text-amber-300"
                  >
                    {formatMad(breakdown.totalCustomsFeesMad)} MAD
                  </td>
                </tr>

                <tr className="bg-emerald-50/90 dark:bg-emerald-950/30">
                  <td className="px-4 py-3 font-extrabold text-emerald-950 dark:text-emerald-200">
                    التكلفة الإجمالية للسلعة واصلة للمغرب (Total Landed)
                  </td>
                  <td className="px-3 py-3 text-center text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    CIF + الديوانة
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-3 text-left font-mono text-sm font-extrabold text-emerald-800 dark:text-emerald-300 sm:text-base"
                  >
                    {formatMad(breakdown.grandTotalLandedMad)} MAD
                  </td>
                </tr>

                <tr className="bg-[#0b192c] text-white dark:bg-[#060f1d]">
                  <td className="px-4 py-3.5 font-extrabold">
                    ثمن التكلفة النهائي للبياسة الواحدة (Coût Unitaire)
                  </td>
                  <td className="px-3 py-3.5 text-center font-mono text-xs font-bold text-amber-300">
                    ÷ {breakdown.quantity}
                  </td>
                  <td
                    dir="ltr"
                    className="px-4 py-3.5 text-left font-mono text-base font-extrabold text-amber-400 sm:text-lg"
                  >
                    {formatMad(breakdown.finalCostPerUnitMad)} MAD
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {breakdown.productTotalMad === 0 && (
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              أدخل ثمن الوحدة وتكلفة الشحن أعلاه لحساب المصاريف الجمركية وثمن التكلفة النهائي لكل قطعة مباشرة بالدرهم.
            </p>
          )}
        </section>

        {/* 4. Required Permits & Certifications */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0b192c] sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0b192c] dark:text-white">
                التراخيص والشهادات المطلوبة (Contrôles & Autorisations)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                فحص صريح لـ ONSSA، ANRT، وزارة الصحة، COC، ووزارة الداخلية / الدفاع
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.permits.map((permit, idx) => {
              const badge = getPermitBadge(permit.status);
              return (
                <div
                  key={`${permit.agencyCode}-${idx}`}
                  className={`rounded-2xl border p-4 transition ${
                    permit.status === "required"
                      ? "border-red-200 bg-red-50/40 dark:border-red-900/60 dark:bg-red-950/20"
                      : permit.status === "conditional"
                        ? "border-amber-200 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/20"
                        : "border-slate-200/70 bg-slate-50/60 dark:border-slate-800 dark:bg-[#112642]/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-[#0b192c] dark:text-white">
                      {permit.agency}
                    </h4>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {permit.details}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Estimated Customs Duties & Import Channels */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0b192c] sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#0b192c] dark:text-white">
                نسب الرسوم ومقارنة قنوات الاستيراد (Droits & Régimes)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                الفرق بين المسافر الشخصي، الشراء عبر الإنترنت، والاستيراد التجاري (DUM)
              </p>
            </div>
          </div>

          {/* Tax Rate KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-center dark:border-slate-800 dark:bg-[#112642]/60">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                رسم الاستيراد (DI)
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#0b192c] dark:text-white">
                {result.taxes.droitImportation}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-center dark:border-slate-800 dark:bg-[#112642]/60">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                الضريبة (TVA)
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#0b192c] dark:text-white">
                {result.taxes.tva}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-center dark:border-slate-800 dark:bg-[#112642]/60">
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                الرسم شبه الضريبي (TPI)
              </p>
              <p className="mt-1 text-lg font-extrabold text-[#0b192c] dark:text-white">
                {result.taxes.taxeParafiscale}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-300/70 bg-emerald-50/70 p-3.5 text-center dark:border-emerald-700/60 dark:bg-emerald-950/30">
              <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                الإجمالي التراكمي التقريبي
              </p>
              <p className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                {result.taxes.estimatedTotalRate}
              </p>
            </div>
          </div>

          {/* 3 Import Channels Comparison */}
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#112642]/40">
              <div className="mb-2 flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Plane className="h-4 w-4" />
                <h4 className="text-xs font-extrabold">
                  المسافر الشخصي (Voyageur / MRE)
                </h4>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {result.taxes.personalTraveler}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#112642]/40">
              <div className="mb-2 flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <ShoppingBag className="h-4 w-4" />
                <h4 className="text-xs font-extrabold">
                  الشراء عبر الإنترنت والبريد (E-commerce)
                </h4>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {result.taxes.ecommercePostal}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#112642]/40">
              <div className="mb-2 flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Briefcase className="h-4 w-4" />
                <h4 className="text-xs font-extrabold">
                  الاستيراد التجاري (Import - DUM)
                </h4>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {result.taxes.commercialImport}
              </p>
            </div>
          </div>
        </section>

        {/* 6. Practical Actionable Advice */}
        <section className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-[#0b192c] via-[#112642] to-[#0d2b3e] p-5 text-white shadow-lg sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">
                نصائح عملية للاستيراد الآمن بدون حجز (Conseils Pratiques)
              </h3>
              <p className="text-xs text-slate-300">
                خطوات واضحة بالدارجة والعربية لتفادي المشاكل في المطار أو الميناء أو البريد
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {result.actionableAdvice.map((tip, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm leading-relaxed text-slate-100 ring-1 ring-white/10"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-100/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <p className="leading-relaxed">
            تنبيه مهني: هذا التحليل استرشادي ومبني على الذكاء الاصطناعي ومدونة الجمارك المغربية (CDII). التصنيف الجمركي النهائي (Code SH) وقيمة التعشير يخضعان حصرياً لتقدير إدارة الجمارك والضرائب غير المباشرة (ADII) والمعشر الجمركي المعتمد (Transitaire agréé).
            {result.modelUsed && (
              <span className="mt-1 block font-mono text-[10px] text-slate-400 dark:text-slate-500">
                AI Model: {result.modelUsed}
              </span>
            )}
          </p>
        </div>
      </div>
    </>
  );
}
