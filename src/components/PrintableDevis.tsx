"use client";

import { CostBreakdown, formatMad } from "@/lib/cost-calculator";
import {
  CustomsAnalysisResult,
  ImportContext,
  PermitCheck,
} from "@/types/customs";

interface PrintableDevisProps {
  result: CustomsAnalysisResult;
  breakdown: CostBreakdown;
  thumbnail?: string | null;
  productDescription?: string;
  importContext?: ImportContext;
  referenceNumber: string;
  usdToMadRate: number;
}

const CONTEXT_LABELS: Record<ImportContext, string> = {
  personal: "مسافر / استعمال شخصي (Voyageur / MRE)",
  ecommerce: "شراء عبر الإنترنت / بريد (E-commerce / Postal)",
  commercial: "استيراد تجاري (Import Commercial - DUM)",
};

function permitStatusText(status: PermitCheck["status"]) {
  if (status === "required") return "مطلوب إجبارياً (Obligatoire)";
  if (status === "conditional") return "مشروط (Conditionnel)";
  return "غير مطلوب غالباً (Non requis)";
}

export function PrintableDevis({
  result,
  breakdown,
  thumbnail,
  productDescription,
  importContext = "personal",
  referenceNumber,
  usdToMadRate,
}: PrintableDevisProps) {
  const formattedDate = new Intl.DateTimeFormat("fr-MA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const statusColorClass =
    result.status === "safe"
      ? "border-emerald-600 bg-emerald-50 text-emerald-900"
      : result.status === "restricted"
        ? "border-amber-600 bg-amber-50 text-amber-950"
        : "border-red-600 bg-red-50 text-red-900";

  return (
    <div
      id="printable-devis"
      dir="rtl"
      className="hidden print:block bg-white text-slate-900 text-xs leading-relaxed"
    >
      {/* Top Formal Header */}
      <div className="flex items-start justify-between border-b-2 border-[#0b192c] pb-4">
        <div>
          <p className="text-[11px] font-bold tracking-wide text-emerald-700">
            MOROCCAN CUSTOMS & IMPORT CHECKER • ADII / CDII
          </p>
          <h1 className="mt-1 text-xl font-extrabold text-[#0b192c]">
            فاحص الديوانة المغربية — تقدير جمركي (Devis Estimatif)
          </h1>
          <p className="mt-0.5 text-[11px] text-slate-600">
            محاكاة استرشادية للتعشير، التراخيص الجمركية، والتكلفة الإجمالية واصلة للمغرب
          </p>
        </div>

        <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-left text-[11px]">
          <div>
            <span className="font-bold text-slate-500">Réf: </span>
            <span dir="ltr" className="font-mono font-extrabold text-[#0b192c]">
              {referenceNumber}
            </span>
          </div>
          <div className="mt-0.5">
            <span className="font-bold text-slate-500">Date: </span>
            <span dir="ltr" className="font-mono text-slate-800">
              {formattedDate}
            </span>
          </div>
          <div className="mt-0.5">
            <span className="font-bold text-slate-500">Taux USD/MAD: </span>
            <span dir="ltr" className="font-mono text-slate-800">
              {usdToMadRate.toFixed(2)} MAD
            </span>
          </div>
        </div>
      </div>

      {/* Product Info + Verdict */}
      <div className="mt-4 grid grid-cols-12 gap-4 rounded-xl border border-slate-300 p-3.5">
        {thumbnail && (
          <div className="col-span-3 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnail}
              alt={result.productName}
              className="h-24 w-24 rounded-lg border border-slate-200 object-cover"
            />
          </div>
        )}
        <div className={thumbnail ? "col-span-9 space-y-1.5" : "col-span-12 space-y-1.5"}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#0b192c]">
              {result.productName}
            </h2>
            <span
              className={`rounded-full border px-3 py-0.5 text-[11px] font-extrabold ${statusColorClass}`}
            >
              {result.statusLabel}
            </span>
          </div>

          {productDescription && (
            <p className="text-[11px] text-slate-600">
              <strong className="text-slate-800">الوصف المدخل:</strong>{" "}
              {productDescription}
            </p>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
            <div className="rounded-lg bg-slate-100 px-2.5 py-1.5">
              <span className="block text-[10px] text-slate-500">
                البند الجمركي (Code SH)
              </span>
              <span dir="ltr" className="font-mono font-extrabold text-[#0b192c]">
                {result.hsCode}
              </span>
            </div>
            <div className="rounded-lg bg-slate-100 px-2.5 py-1.5">
              <span className="block text-[10px] text-slate-500">
                طريقة الاستيراد (Régime)
              </span>
              <span className="font-bold text-slate-800">
                {CONTEXT_LABELS[importContext]}
              </span>
            </div>
            <div className="rounded-lg bg-slate-100 px-2.5 py-1.5">
              <span className="block text-[10px] text-slate-500">
                الكمية (Quantité)
              </span>
              <span className="font-extrabold text-slate-900">
                {breakdown.quantity} قطعة (Unité)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Financial Breakdown Table */}
      <div className="mt-4">
        <h3 className="mb-2 text-sm font-extrabold text-[#0b192c]">
          1. التفصيل المالي وتكلفة التعشير (Décompte Financier Estimatif en MAD)
        </h3>
        <table className="w-full border-collapse overflow-hidden rounded-lg border border-slate-300 text-xs">
          <thead>
            <tr className="bg-[#0b192c] text-white">
              <th className="border border-slate-700 px-3 py-2 text-right font-bold">
                البيان (Désignation)
              </th>
              <th className="border border-slate-700 px-3 py-2 text-center font-bold">
                النسبة / الأساس
              </th>
              <th className="border border-slate-700 px-3 py-2 text-left font-bold">
                المبلغ بالدرهم (MAD)
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 px-3 py-1.5 font-semibold">
                ثمن السلعة الإجمالي (Valeur Marchandise FOB)
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-center text-slate-600">
                {breakdown.quantity} قطعة
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-left font-mono font-bold">
                {formatMad(breakdown.productTotalMad)} MAD
              </td>
            </tr>
            <tr className="bg-slate-50">
              <td className="border border-slate-300 px-3 py-1.5 font-semibold">
                تكلفة الشحن والنقل (Fret & Transport)
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-center text-slate-600">
                تقديري
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-left font-mono font-bold">
                {formatMad(breakdown.shippingMad)} MAD
              </td>
            </tr>
            <tr className="bg-slate-100 font-bold">
              <td className="border border-slate-300 px-3 py-1.5 text-[#0b192c]">
                القيمة الجمركية الخاضعة للضريبة (Valeur CIF = السلعة + الشحن)
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-center text-slate-700">
                Base CIF
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-left font-mono text-[#0b192c]">
                {formatMad(breakdown.cifMad)} MAD
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-1.5">
                رسوم الاستيراد (Droit d&apos;Importation - DI)
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-center font-mono">
                {breakdown.diRatePercent}% × CIF
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-left font-mono">
                {formatMad(breakdown.diMad)} MAD
              </td>
            </tr>
            <tr className="bg-slate-50">
              <td className="border border-slate-300 px-3 py-1.5">
                الضريبة شبه الجمركية (Taxe Parafiscale - TPI)
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-center font-mono">
                {breakdown.tpiRatePercent}% × CIF
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-left font-mono">
                {formatMad(breakdown.tpiMad)} MAD
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-1.5">
                الضريبة على القيمة المضافة (TVA sur CIF + DI + TPI)
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-center font-mono">
                {breakdown.tvaRatePercent}%
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-1.5 text-left font-mono">
                {formatMad(breakdown.tvaMad)} MAD
              </td>
            </tr>
            <tr className="bg-amber-50 font-extrabold">
              <td className="border border-slate-300 px-3 py-2 text-amber-950">
                مجموع مصاريف الديوانة التقديرية (Total Droits & Taxes ADII)
              </td>
              <td className="border border-slate-300 px-3 py-2 text-center text-amber-900">
                DI + TPI + TVA
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-2 text-left font-mono text-amber-950">
                {formatMad(breakdown.totalCustomsFeesMad)} MAD
              </td>
            </tr>
            <tr className="bg-emerald-50 font-extrabold">
              <td className="border border-slate-300 px-3 py-2 text-emerald-950">
                التكلفة الإجمالية للسلعة واصلة للمغرب (Coût Total Rendu Maroc)
              </td>
              <td className="border border-slate-300 px-3 py-2 text-center text-emerald-900">
                CIF + Douane
              </td>
              <td dir="ltr" className="border border-slate-300 px-3 py-2 text-left font-mono text-sm text-emerald-950">
                {formatMad(breakdown.grandTotalLandedMad)} MAD
              </td>
            </tr>
            <tr className="bg-[#0b192c] font-extrabold text-white">
              <td className="border border-slate-700 px-3 py-2">
                ثمن التكلفة النهائي للبياسة الواحدة (Coût de Revient Unitaire)
              </td>
              <td className="border border-slate-700 px-3 py-2 text-center text-amber-300">
                ÷ {breakdown.quantity}
              </td>
              <td dir="ltr" className="border border-slate-700 px-3 py-2 text-left font-mono text-sm text-amber-300">
                {formatMad(breakdown.finalCostPerUnitMad)} MAD
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Permits Summary Table */}
      <div className="mt-4">
        <h3 className="mb-2 text-sm font-extrabold text-[#0b192c]">
          2. ملخص التراخيص والشهادات المطلوبة (Contrôles & Autorisations)
        </h3>
        <table className="w-full border-collapse border border-slate-300 text-[11px]">
          <thead>
            <tr className="bg-slate-100 text-slate-800">
              <th className="border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                الجهة الرقابية (Organisme)
              </th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-center font-bold">
                الحالة (Statut)
              </th>
              <th className="border border-slate-300 px-2.5 py-1.5 text-right font-bold">
                ملاحظات (Détails)
              </th>
            </tr>
          </thead>
          <tbody>
            {result.permits.map((p, i) => (
              <tr key={`${p.agencyCode}-${i}`}>
                <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-[#0b192c]">
                  {p.agency}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-center font-bold">
                  {permitStatusText(p.status)}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                  {p.details}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Disclaimer Footer */}
      <div className="mt-5 rounded-xl border border-slate-300 bg-slate-50 p-3 text-[10px] leading-relaxed text-slate-600">
        <strong className="text-slate-900">
          إخلاء مسؤولية (Avertissement / Disclaimer):
        </strong>{" "}
        هذا التقدير (Devis Estimatif) استرشادي فقط ومبني على قواعد مدونة الجمارك والضرائب غير المباشرة المغربية (CDII) وقانون المالية. لا يشمل هذا الحساب مصاريف المعشر الجمركي (Honoraires Transitaire)، مصاريف التخزين بالميناء/المطار (Magasinage / Surestaries)، أو رسوم ملف شركات الشحن السريع. التصنيف الجمركي النهائي (Code SH) والقيمة الجمركية يخضعان حصرياً لإدارة الجمارك والضرائب غير المباشرة (ADII).
      </div>
    </div>
  );
}
