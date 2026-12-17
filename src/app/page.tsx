"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Plane,
  ScanSearch,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { ImageUploader } from "@/components/ImageUploader";
import { LoadingSteps } from "@/components/LoadingSteps";
import { AnalysisDashboard } from "@/components/AnalysisDashboard";
import { HistorySidebar } from "@/components/HistorySidebar";
import {
  CompressedImage,
  createHistoryThumbnail,
} from "@/lib/image-compression";
import {
  clearSavedChecks,
  deleteSavedCheck,
  loadSavedChecks,
  saveCheckToHistory,
} from "@/lib/storage";
import {
  Currency,
  CustomsAnalysisResult,
  ImportContext,
  SavedCheck,
  SavedCheckInputSummary,
} from "@/types/customs";

const THEME_STORAGE_KEY = "diwana_checker_theme_v1";

const QUICK_EXAMPLES: Array<{
  label: string;
  description: string;
  quantity: string;
  unitPrice: string;
  currency: Currency;
  shippingCost: string;
  shippingCurrency: Currency;
  context: ImportContext;
}> = [
  {
    label: "درون DJI Mini 4 Pro",
    description: "طائرة بدون طيار DJI Mini 4 Pro مع كاميرا 4K وجهاز تحكم عن بعد",
    quantity: "1",
    unitPrice: "750",
    currency: "USD",
    shippingCost: "45",
    shippingCurrency: "USD",
    context: "personal",
  },
  {
    label: "سماعات Bluetooth (تجاري)",
    description:
      "سماعات أذن لاسلكية Bluetooth TWS مع علبة شحن USB-C للاستيراد التجاري",
    quantity: "100",
    unitPrice: "12",
    currency: "USD",
    shippingCost: "180",
    shippingCurrency: "USD",
    context: "commercial",
  },
  {
    label: "مكمل غذائي (أونلاين)",
    description: "علبة مكمل غذائي Whey Protein Isolate 2kg من موقع أوروبي",
    quantity: "2",
    unitPrice: "65",
    currency: "USD",
    shippingCost: "25",
    shippingCurrency: "USD",
    context: "ecommerce",
  },
];

export default function HomePage() {
  const [darkMode, setDarkMode] = useState(false);
  const [images, setImages] = useState<CompressedImage[]>([]);
  const [productDescription, setProductDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [currency, setCurrency] = useState<Currency>("MAD");
  const [shippingCost, setShippingCost] = useState("");
  const [shippingCurrency, setShippingCurrency] = useState<Currency>("MAD");
  const [importContext, setImportContext] = useState<ImportContext>("personal");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CustomsAnalysisResult | null>(null);
  const [activeCheckId, setActiveCheckId] = useState<string | null>(null);
  const [activeInputSummary, setActiveInputSummary] = useState<
    SavedCheckInputSummary | undefined
  >(undefined);
  const [activeThumbnail, setActiveThumbnail] = useState<string | null>(null);

  const [history, setHistory] = useState<SavedCheck[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Initialize theme and localStorage history on mount without hydration mismatch
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      const prefersDark =
        savedTheme === "dark" ||
        (!savedTheme &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);

      setDarkMode(prefersDark);
      document.documentElement.classList.toggle("dark", prefersDark);
      setHistory(loadSavedChecks());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
  };

  const handleApplyExample = (example: (typeof QUICK_EXAMPLES)[number]) => {
    setProductDescription(example.description);
    setQuantity(example.quantity);
    setUnitPrice(example.unitPrice);
    setCurrency(example.currency);
    setShippingCost(example.shippingCost);
    setShippingCurrency(example.shippingCurrency);
    setImportContext(example.context);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (images.length === 0 && !productDescription.trim()) {
      setError(
        "يرجى رفع صورة واحدة على الأقل للمنتج أو إدخال وصف المنتج للبدء."
      );
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const parsedQty = quantity ? Number(quantity) : undefined;
      const parsedPrice = unitPrice ? Number(unitPrice) : undefined;
      const parsedShipping = shippingCost ? Number(shippingCost) : undefined;

      const inputSummary: SavedCheckInputSummary = {
        productDescription: productDescription.trim() || undefined,
        quantity:
          parsedQty && !Number.isNaN(parsedQty) && parsedQty > 0
            ? parsedQty
            : 1,
        unitPrice:
          parsedPrice && !Number.isNaN(parsedPrice) && parsedPrice > 0
            ? parsedPrice
            : undefined,
        currency,
        shippingCost:
          parsedShipping && !Number.isNaN(parsedShipping) && parsedShipping > 0
            ? parsedShipping
            : undefined,
        shippingCurrency,
        importContext,
      };

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          images: images.map((img) => img.dataUrl),
          ...inputSummary,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(
          data?.error ||
            "تعذر إتمام التحليل الجمركي حالياً. يرجى المحاولة مجدداً."
        );
        return;
      }

      const analysis = data as CustomsAnalysisResult;
      const thumbnail =
        images.length > 0
          ? await createHistoryThumbnail(images[0].dataUrl, 180)
          : null;

      const newId = `DEV-ADII-${Date.now().toString().slice(-6)}`;
      const savedEntry: SavedCheck = {
        id: newId,
        createdAt: new Date().toISOString(),
        thumbnail: thumbnail || null,
        inputSummary,
        result: analysis,
      };

      const updatedHistory = saveCheckToHistory(savedEntry);
      setHistory(updatedHistory);
      setActiveCheckId(newId);
      setActiveInputSummary(inputSummary);
      setActiveThumbnail(thumbnail || null);
      setResult(analysis);
    } catch {
      setError(
        "تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت وحاول مرة أخرى."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSaved = (item: SavedCheck) => {
    setResult(item.result);
    setActiveCheckId(item.id);
    setActiveInputSummary(item.inputSummary);
    setActiveThumbnail(item.thumbnail);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteSaved = (id: string) => {
    const updated = deleteSavedCheck(id);
    setHistory(updated);
    if (activeCheckId === id) {
      setActiveCheckId(null);
    }
  };

  const handleClearAll = () => {
    clearSavedChecks();
    setHistory([]);
    setActiveCheckId(null);
  };

  const handleReset = () => {
    setImages([]);
    setProductDescription("");
    setQuantity("1");
    setUnitPrice("");
    setShippingCost("");
    setResult(null);
    setActiveCheckId(null);
    setActiveInputSummary(undefined);
    setActiveThumbnail(null);
    setError(null);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="print:hidden">
        <Navbar
          darkMode={darkMode}
          onToggleTheme={toggleTheme}
          historyCount={history.length}
          onOpenHistory={() => setHistoryOpen(true)}
        />
      </div>

      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-bl from-[#0b192c] via-[#112642] to-[#0a2a2f] px-4 py-8 text-white dark:border-slate-800/80 sm:px-6 sm:py-10 print:hidden">
        <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative mx-auto max-w-6xl">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                تحليل بالذكاء الاصطناعي وفق مدونة الجمارك المغربية (CDII) وقانون المالية
              </span>
            </div>
            <h2 className="text-2xl font-extrabold leading-snug sm:text-3xl">
              واش هاد السلعة غادي دوز في الديوانة المغربية بلا مشاكل؟
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              ارفع صور المنتج (حتى 3 صور) واحصل فوراً على تقييم جمركي مفصل: حالة السماح أو المنع، البند الجمركي المقدر (
              <span className="font-mono text-amber-300">Code SH</span>)، التراخيص اللازمة (ONSSA، ANRT، COC، الصحة، الداخلية)، حاسبة التكلفة بالدرهم وتقدير{" "}
              <span className="font-bold text-amber-300">Devis PDF</span>.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:p-0">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start print:block">
          {/* Form Column */}
          <div className="lg:col-span-5 print:hidden">
            <form
              onSubmit={handleSubmit}
              className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-lg shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0b192c] sm:p-6"
            >
              <ImageUploader
                images={images}
                onChange={setImages}
                disabled={isLoading}
              />

              {/* Import Context Selector */}
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  طريقة الإدخال / الاستيراد
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      id: "personal" as ImportContext,
                      label: "مسافر / شخصي",
                      Icon: Plane,
                    },
                    {
                      id: "ecommerce" as ImportContext,
                      label: "أونلاين / بريد",
                      Icon: ShoppingBag,
                    },
                    {
                      id: "commercial" as ImportContext,
                      label: "تجاري (DUM)",
                      Icon: Briefcase,
                    },
                  ].map(({ id, label, Icon }) => {
                    const active = importContext === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={isLoading}
                        onClick={() => setImportContext(id)}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center text-xs font-bold transition ${
                          active
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500/40 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 dark:border-slate-700/80 dark:bg-[#112642]/40 dark:text-slate-300"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Product Name / Description */}
              <div className="space-y-2">
                <label
                  htmlFor="product-description"
                  className="text-sm font-bold text-slate-800 dark:text-slate-100"
                >
                  اسم المنتج أو وصف إضافي{" "}
                  <span className="font-normal text-slate-400">(اختياري)</span>
                </label>
                <textarea
                  id="product-description"
                  rows={3}
                  disabled={isLoading}
                  value={productDescription}
                  onChange={(e) => setProductDescription(e.target.value)}
                  placeholder="مثال: راوتر Wi-Fi 6E مع شريحة 5G، أو قطع غيار سيارات أصلية..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#112642]/50 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-emerald-400"
                />

                {/* Quick Examples */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-semibold text-slate-400">
                    أمثلة سريعة:
                  </span>
                  {QUICK_EXAMPLES.map((ex) => (
                    <button
                      key={ex.label}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleApplyExample(ex)}
                      className="rounded-full border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-amber-500/60 dark:hover:text-amber-300"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity, Unit Price & Shipping Cost */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="quantity"
                    className="text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    الكمية المقدرة
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    min="1"
                    disabled={isLoading}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="1"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#112642]/50 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="unit-price"
                    className="text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    سعر الوحدة{" "}
                    <span className="font-normal text-slate-400">(اختياري)</span>
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#112642]/50">
                    <input
                      id="unit-price"
                      type="number"
                      min="0"
                      step="any"
                      disabled={isLoading}
                      value={unitPrice}
                      onChange={(e) => setUnitPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-transparent px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none dark:text-white"
                    />
                    <select
                      aria-label="عملة سعر الوحدة"
                      disabled={isLoading}
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as Currency)}
                      className="border-r border-slate-200 bg-slate-100 px-2.5 text-xs font-extrabold text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
                    >
                      <option value="MAD">MAD</option>
                      <option value="USD">USD</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="shipping-cost"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    <Truck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      تكلفة الشحن والنقل (Shipping & Freight){" "}
                      <span className="font-normal text-slate-400">
                        (اختياري — لحساب CIF والتكلفة النهائية)
                      </span>
                    </span>
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:border-slate-700 dark:bg-[#112642]/50">
                    <input
                      id="shipping-cost"
                      type="number"
                      min="0"
                      step="any"
                      disabled={isLoading}
                      value={shippingCost}
                      onChange={(e) => setShippingCost(e.target.value)}
                      placeholder="مثال: 250 درهم أو 50 دولار"
                      className="w-full bg-transparent px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none dark:text-white"
                    />
                    <select
                      aria-label="عملة الشحن"
                      disabled={isLoading}
                      value={shippingCurrency}
                      onChange={(e) =>
                        setShippingCurrency(e.target.value as Currency)
                      }
                      className="border-r border-slate-200 bg-slate-100 px-2.5 text-xs font-extrabold text-slate-700 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
                    >
                      <option value="MAD">MAD</option>
                      <option value="USD">USD</option>
                    </select>
                  </div>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  <p className="leading-relaxed">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-emerald-600 to-emerald-700 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/20 transition hover:from-emerald-500 hover:to-emerald-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ScanSearch className="h-5 w-5" />
                <span>
                  {isLoading
                    ? "جاري تحليل المنتج..."
                    : "فحص المنتج في الديوانة المغربية"}
                </span>
              </button>
            </form>
          </div>

          {/* Results Column */}
          <div className="lg:col-span-7 print:w-full">
            {isLoading ? (
              <LoadingSteps />
            ) : result ? (
              <AnalysisDashboard
                key={activeCheckId || "current-analysis"}
                result={result}
                inputSummary={activeInputSummary}
                thumbnail={activeThumbnail}
                referenceNumber={activeCheckId || undefined}
                onNewCheck={handleReset}
              />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-[#0b192c]/60 sm:p-12 print:hidden">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#0b192c] to-emerald-700 text-amber-400 shadow-lg">
                  <ScanSearch className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-extrabold text-[#0b192c] dark:text-white">
                  تقرير الفحص الجمركي سيظهر هنا
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  ارفع صور المنتج أو اكتب وصفه على اليمين، وسيقوم النظام بتحليل وضعيته الجمركية بالمغرب وإعطائك بطاقة مفصلة تشمل:
                </p>

                <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-3 text-right sm:grid-cols-2">
                  {[
                    {
                      title: "حالة السماح أو المنع",
                      desc: "مؤشر أخضر (آمن)، أصفر (مقيد)، أو أحمر (ممنوع/خطير)",
                    },
                    {
                      title: "حاسبة التكلفة بالدرهم",
                      desc: "CIF + DI + TPI 0.25% + TVA وثمن التكلفة للبياسة الواحدة",
                    },
                    {
                      title: "فحص التراخيص الإجبارية",
                      desc: "ONSSA، ANRT، وزارة الصحة، COC، ووزارة الداخلية",
                    },
                    {
                      title: "تحميل Devis PDF",
                      desc: "تقدير جمركي احترافي قابل للطباعة أو الحفظ بضغطة زر",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-[#112642]/50"
                    >
                      <h4 className="text-xs font-extrabold text-[#0b192c] dark:text-amber-300">
                        {item.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 py-4 text-center text-xs text-slate-500 dark:border-slate-800/80 dark:bg-[#0b192c]/70 dark:text-slate-400 print:hidden">
        فاحص الديوانة المغربية — أداة مساعدة استرشادية مبنية على مدونة الجمارك والضرائب غير المباشرة (CDII / ADII)
      </footer>

      <div className="print:hidden">
        <HistorySidebar
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          items={history}
          activeId={activeCheckId}
          onSelect={handleSelectSaved}
          onDelete={handleDeleteSaved}
          onClearAll={handleClearAll}
        />
      </div>
    </div>
  );
}
