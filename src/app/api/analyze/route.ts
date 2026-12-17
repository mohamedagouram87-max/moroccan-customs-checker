import https from "node:https";
import { NextRequest, NextResponse } from "next/server";
import {
  CheckRequestPayload,
  CustomsAnalysisResult,
  PermitCheck,
  RiskStatus,
} from "@/types/customs";

const SYSTEM_PROMPT = `You are an expert Moroccan Customs Broker (Transitaire agréé en douane au Maroc - ADII) with deep mastery of the Moroccan Code des Douanes et Impôts Indirects (CDII), the latest Moroccan Finance Laws (Loi de Finances 2024/2025/2026), and all Moroccan border control agencies.

Your task is to analyze the uploaded product image(s) and/or user-provided details and return a STRICT, VALID JSON object (no markdown fences, no extra commentary outside JSON) written in clear, natural Arabic enriched with Moroccan Darija and accurate French customs technical terms (e.g., DUM, Code SH, Franchise, Droit d'Importation, Taxe Parafiscale, Homologation ANRT, COC, Mainlevée, حجز).

REGULATORY RULES YOU MUST APPLY ACCURATELY:
1. Status Classification ("status"):
   - "safe": Allowed without special permits or complex restrictions ("مسموح بدون تعقيدات").
   - "restricted": Allowed but requires prior authorization, certification, homologation, or specific commercial paperwork ("مقيد / يحتاج ترخيص").
   - "prohibited": Strictly prohibited or extremely high seizure risk in Morocco without exceptional ministerial/military authorization ("ممنوع أو خطير جداً"). Examples: drones (الدرونات ممنوعة بدون ترخيص مسبق من وزارة الداخلية/DGAC), spy/hidden cameras (كاميرات التجسس), high-power lasers, counterfeit goods (السلع المقلدة), weapons/tactical optics/night vision, metal detectors without authorization, walkie-talkies without ANRT license, restricted pharmaceuticals/supplements without DMP/ONSSA.

2. Mandatory Agency Checks ("permits") — ALWAYS include all 5 of these agencies in the array (even if "not_required"), plus any other relevant agency if applicable:
   - ONSSA (المكتب الوطني للسلامة الصحية للمنتجات الغذائية): Food, supplements, cosmetics with animal/plant origin, agricultural products, pet food, food-contact materials.
   - ANRT (الوكالة الوطنية لتقنين المواصلات): Telecom & radio equipment (smartphones, routers, Wi-Fi/Bluetooth devices, GPS trackers, walkie-talkies, IoT modules). Note: commercial import requires Homologation ANRT; personal 1-2 units may have tolerance except walkie-talkies/jammer/unlicensed radio.
   - Ministère de la Santé / DMP (وزارة الصحة - مديرية الأدوية والصيدلة): Medicines, medical devices, dermal/cosmetic clinical products, certain health supplements.
   - COC - Certificat de Conformité (شهادة المطابقة - MCINET / Apave / Bureau Veritas / TUV): Industrial products subject to Moroccan conformity control (electrical appliances, chargers, toys, auto parts, textiles, tires, gas appliances, construction materials) especially for commercial imports.
   - Ministère de l'Intérieur / Défense / DGAC (وزارة الداخلية / الدفاع): Drones, hidden/spy cameras, high-power lasers, military/tactical gear, night-vision, metal detectors, satellite phones.

3. Duties & Taxes ("taxes"):
   - Estimate Droit d'Importation (DI %): e.g., 2.5%, 10%, 17.5%, 30%, or 40% depending on Moroccan tariff (Tarif des Droits de Douane - ADII).
   - TVA: usually 20% (or reduced 10%/0% if applicable).
   - Taxe Parafiscale à l'Importation (TPI): 0.25%.
   - Always include numeric fields: "diRatePercent" (number, e.g. 2.5 or 30), "tvaRatePercent" (number, e.g. 20), and "tpiRatePercent" (number, e.g. 0.25).
   - Explain clearly the 3 import channels:
     * personalTraveler: Franchise voyageur 2000 MAD pour résidents (et régime MRE jusqu'à 20 000 MAD sous conditions), uniquement pour usage personnel et quantités non commerciales.
     * commercialImport: Procédure DUM (Déclaration Unique des Marchandises) via un transitaire agréé, registre de commerce/ICE, facture commerciale, liste de colisage, titre d'importation / engagement d'importation, et contrôles normatifs (COC/ANRT/ONSSA).
     * ecommercePostal: Achats en ligne via Poste Maroc / DHL / FedEx / Aramex — taxés dès 1 MAD (suppression de l'ancienne franchise de 1250 MAD par la Loi de Finances), plus frais de dédouanement du transporteur.
   - If unitPrice and quantity are provided, calculate a realistic estimatedTotalMad string (convert USD to MAD using ~10 MAD per 1 USD, include shipping in CIF if provided, and apply cumulative formula: CIF + DI + TPI, then + TVA on the subtotal). If no price is provided, set estimatedTotalMad to null.

4. Actionable Advice ("actionableAdvice"):
   - Provide 4 to 6 concrete, practical bullet points in clear Arabic/Darija on how to import this specific product safely without seizure (حجز) or surprise fees.

RETURN ONLY THIS EXACT JSON STRUCTURE:
{
  "status": "safe" | "restricted" | "prohibited",
  "statusLabel": "مسموح بدون تعقيدات" | "مقيد / يحتاج ترخيص" | "ممنوع أو خطير جداً",
  "summary": "ملخص واضح ومباشر من جملتين بالعربية/الدارجة",
  "productName": "اسم المنتج بالعربية (مع الاسم الفرنسي/الإنجليزي)",
  "productCategory": "فئة المنتج",
  "hsCode": "XXXX.XX.XX.XX",
  "hsCodeDescription": "وصف البند الجمركي Code SH المقدر",
  "permits": [
    {
      "agency": "المكتب الوطني للسلامة الصحية (ONSSA)",
      "agencyCode": "ONSSA",
      "status": "required" | "conditional" | "not_required",
      "details": "شرح مختصر وواضح بالعربية/الدارجة"
    },
    {
      "agency": "الوكالة الوطنية لتقنين المواصلات (ANRT)",
      "agencyCode": "ANRT",
      "status": "required" | "conditional" | "not_required",
      "details": "شرح مختصر وواضح"
    },
    {
      "agency": "وزارة الصحة (Ministère de la Santé / DMP)",
      "agencyCode": "SANTE",
      "status": "required" | "conditional" | "not_required",
      "details": "شرح مختصر وواضح"
    },
    {
      "agency": "شهادة المطابقة (COC - Certificat de Conformité)",
      "agencyCode": "COC",
      "status": "required" | "conditional" | "not_required",
      "details": "شرح مختصر وواضح"
    },
    {
      "agency": "وزارة الداخلية / الدفاع (Intérieur / Défense)",
      "agencyCode": "INTERIEUR",
      "status": "required" | "conditional" | "not_required",
      "details": "شرح مختصر وواضح"
    }
  ],
  "taxes": {
    "droitImportation": "مثال: 2.5% أو 30%",
    "tva": "20%",
    "taxeParafiscale": "0.25%",
    "diRatePercent": 2.5,
    "tvaRatePercent": 20,
    "tpiRatePercent": 0.25,
    "estimatedTotalRate": "النسبة الإجمالية التقريبية التراكمية مثل ~23.3%",
    "estimatedTotalMad": "تقدير بالدرهم المغربي إذا تم إدخال السعر والكمية، أو null",
    "personalTraveler": "شرح حالة المسافر الشخصي (Franchise 2000 MAD / MRE)",
    "commercialImport": "شرح حالة الاستيراد التجاري (DUM)",
    "ecommercePostal": "شرح حالة الشراء عبر الإنترنت والبريد (خاضع للضريبة من 1 درهم)"
  },
  "actionableAdvice": [
    "نصيحة عملية 1 لتفادي الحجز (حجز الديوانة)",
    "نصيحة عملية 2",
    "نصيحة عملية 3",
    "نصيحة عملية 4"
  ],
  "seizureRiskWarning": "تحذير واضح ومباشر إذا كان هناك خطر حجز أو مصادرة، أو null إذا كان المنتج آمناً"
}`;

// Verified active OpenRouter vision models (tested working first, then free fallbacks)
const ACTIVE_VISION_MODELS = [
  "google/gemini-2.5-flash-lite",
  "qwen/qwen2.5-vl-72b-instruct",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
];

/**
 * Sends a POST request over IPv4 using node:https to avoid Node 22 undici
 * Happy Eyeballs 250ms autoSelectFamily timeouts / IPv6 ENETUNREACH on Windows.
 */
function postOpenRouterIPv4(
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs = 60000
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const bodyStr = JSON.stringify(payload);
    const req = https.request(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        family: 4,
        timeout: timeoutMs,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(bodyStr),
          "HTTP-Referer": "https://diwana-checker.local",
          "X-Title": "Moroccan Customs & Import Checker (ADII)",
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => {
          resolve({
            status: res.statusCode ?? 500,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`OpenRouter request timed out after ${timeoutMs}ms`));
    });
    req.on("error", (err) => reject(err));
    req.write(bodyStr);
    req.end();
  });
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }

    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }

    throw new Error("Could not parse JSON from AI response");
  }
}

function parsePercent(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value;
  }
  if (typeof value === "string") {
    const match = value.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
    if (match) {
      const num = parseFloat(match[1]);
      if (Number.isFinite(num) && num >= 0 && num <= 200) {
        return num;
      }
    }
  }
  return fallback;
}

function normalizeResult(
  parsed: Record<string, unknown>,
  modelUsed: string
): CustomsAnalysisResult {
  const rawStatus = String(parsed.status || "restricted").toLowerCase();
  const status: RiskStatus =
    rawStatus === "safe" ||
    rawStatus === "restricted" ||
    rawStatus === "prohibited"
      ? rawStatus
      : "restricted";

  const defaultStatusLabels: Record<RiskStatus, string> = {
    safe: "مسموح بدون تعقيدات",
    restricted: "مقيد / يحتاج ترخيص",
    prohibited: "ممنوع أو خطير جداً",
  };

  const rawPermits = Array.isArray(parsed.permits) ? parsed.permits : [];
  const permits: PermitCheck[] = rawPermits.map((p: Record<string, unknown>) => {
    const pStatus = String(p?.status || "not_required");
    return {
      agency: String(p?.agency || "جهة رقابية"),
      agencyCode: String(p?.agencyCode || "ADII"),
      status:
        pStatus === "required" ||
        pStatus === "conditional" ||
        pStatus === "not_required"
          ? pStatus
          : "conditional",
      details: String(p?.details || "يرجى التأكد من المتطلبات قبل الاستيراد."),
    };
  });

  const rawTaxes = (parsed.taxes || {}) as Record<string, unknown>;
  const rawAdvice = Array.isArray(parsed.actionableAdvice)
    ? parsed.actionableAdvice.map((a) => String(a)).filter(Boolean)
    : [];

  const diStr = String(rawTaxes.droitImportation || "2.5%");
  const tvaStr = String(rawTaxes.tva || "20%");
  const tpiStr = String(rawTaxes.taxeParafiscale || "0.25%");

  const diRatePercent = parsePercent(
    rawTaxes.diRatePercent ?? diStr,
    parsePercent(diStr, 2.5)
  );
  const tvaRatePercent = parsePercent(
    rawTaxes.tvaRatePercent ?? tvaStr,
    parsePercent(tvaStr, 20)
  );
  const tpiRatePercent = parsePercent(
    rawTaxes.tpiRatePercent ?? tpiStr,
    parsePercent(tpiStr, 0.25)
  );

  return {
    status,
    statusLabel: String(parsed.statusLabel || defaultStatusLabels[status]),
    summary: String(
      parsed.summary ||
        "تم تحليل المنتج وفق مقتضيات مدونة الجمارك والضرائب غير المباشرة (CDII)."
    ),
    productName: String(parsed.productName || "منتج غير محدد بدقة"),
    productCategory: String(parsed.productCategory || "سلع عامة"),
    hsCode: String(parsed.hsCode || "غير محدد"),
    hsCodeDescription: String(
      parsed.hsCodeDescription || "تصنيف جمركي تقديري (Code SH)"
    ),
    permits,
    taxes: {
      droitImportation: diStr,
      tva: tvaStr,
      taxeParafiscale: tpiStr,
      diRatePercent,
      tvaRatePercent,
      tpiRatePercent,
      estimatedTotalRate: String(rawTaxes.estimatedTotalRate || "~23.3%"),
      estimatedTotalMad:
        rawTaxes.estimatedTotalMad &&
        String(rawTaxes.estimatedTotalMad).toLowerCase() !== "null"
          ? String(rawTaxes.estimatedTotalMad)
          : null,
      personalTraveler: String(
        rawTaxes.personalTraveler ||
          "للمسافر الشخصي: الإعفاء الجمركي (Franchise) في حدود 2000 درهم للاستعمال الشخصي غير التجاري (وتصل إلى 20,000 درهم للجالية MRE بشروط)."
      ),
      commercialImport: String(
        rawTaxes.commercialImport ||
          "للاستيراد التجاري: يتطلب تصريحاً جمركياً (DUM) عبر معشر جمركي (Transitaire)، فاتورة تجارية، وسجلاً تجارياً مع استيفاء الشهادات المطلوبة."
      ),
      ecommercePostal: String(
        rawTaxes.ecommercePostal ||
          "للشراء عبر الإنترنت والبريد (E-commerce / Poste / Express): يخضع للرسوم الجمركية والضريبة على القيمة المضافة ابتداءً من 1 درهم حسب قانون المالية الجديد."
      ),
    },
    actionableAdvice:
      rawAdvice.length > 0
        ? rawAdvice
        : [
            "احتفظ دائماً بالفاتورة الأصلية (Facture) التي توضح القيمة الحقيقية للمنتج لتفادي إعادة التقييم الجمركي.",
            "استشر معشراً جمركياً (Transitaire agréé) قبل شحن كميات تجارية للتأكد من البند الجمركي النهائي (Code SH).",
          ],
    seizureRiskWarning:
      parsed.seizureRiskWarning &&
      String(parsed.seizureRiskWarning).toLowerCase() !== "null"
        ? String(parsed.seizureRiskWarning)
        : null,
    modelUsed,
  };
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey || apiKey === "your_openrouter_api_key_here") {
      return NextResponse.json(
        {
          error:
            "مفتاح OpenRouter API غير مضبوط. يرجى إضافة OPENROUTER_API_KEY داخل ملف .env.local ثم إعادة تشغيل السيرفر.",
          code: "MISSING_API_KEY",
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as CheckRequestPayload;
    const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
    const productDescription = body.productDescription?.trim() || "";

    if (images.length === 0 && !productDescription) {
      return NextResponse.json(
        {
          error: "يرجى رفع صورة واحدة على الأقل للمنتج أو كتابة وصفه للتحليل.",
        },
        { status: 400 }
      );
    }

    const contextLabels: Record<string, string> = {
      personal: "استعمال شخصي / مسافر (Personal Traveler)",
      commercial: "استيراد تجاري (Commercial Import - DUM)",
      ecommerce: "شراء عبر الإنترنت / طرد بريدي (E-commerce / Postal)",
    };

    const userTextParts: string[] = [
      "قم بتحليل هذا المنتج وفق قوانين الجمارك المغربية (ADII - CDII) وقانون المالية الأخير:",
    ];
    if (productDescription) {
      userTextParts.push(`- وصف المنتج من المستخدم: ${productDescription}`);
    }
    if (body.quantity && body.quantity > 0) {
      userTextParts.push(`- الكمية المقدرة: ${body.quantity} قطعة`);
    }
    if (body.importContext && contextLabels[body.importContext]) {
      userTextParts.push(
        `- طبيعة الاستيراد: ${contextLabels[body.importContext]}`
      );
    }
    if (body.unitPrice && body.unitPrice > 0) {
      const currency = body.currency || "MAD";
      const total = body.unitPrice * (body.quantity || 1);
      userTextParts.push(
        `- السعر التقديري للوحدة: ${body.unitPrice} ${currency} (الإجمالي التقريبي للسلعة: ${total} ${currency})`
      );
    }
    if (body.shippingCost && body.shippingCost > 0) {
      const shipCurr = body.shippingCurrency || body.currency || "MAD";
      userTextParts.push(
        `- تكلفة الشحن والنقل المقدرة: ${body.shippingCost} ${shipCurr}`
      );
    }
    userTextParts.push(
      "أعد النتيجة بصيغة JSON فقط حسب البنية المطلوبة بدقة."
    );

    const content: Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    > = [{ type: "text", text: userTextParts.join("\n") }];

    for (const imgDataUrl of images) {
      if (typeof imgDataUrl === "string" && imgDataUrl.startsWith("data:image/")) {
        content.push({
          type: "image_url",
          image_url: { url: imgDataUrl },
        });
      }
    }

    const configuredModel = process.env.OPENROUTER_MODEL?.trim();
    const modelsToTry = configuredModel
      ? [
          configuredModel,
          ...ACTIVE_VISION_MODELS.filter((m) => m !== configuredModel),
        ]
      : ACTIVE_VISION_MODELS;

    let lastErrorMessage = "تعذر الاتصال بخدمة التحليل الذكي.";
    let lastStatus = 502;

    for (const model of modelsToTry) {
      const response = await postOpenRouterIPv4(apiKey, {
        model,
        temperature: 0.2,
        max_tokens: 2400,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content },
        ],
      });

      if (response.status < 200 || response.status >= 300) {
        lastStatus = response.status;

        if (response.status === 401) {
          return NextResponse.json(
            {
              error: `مفتاح OpenRouter API غير صالح (401): ${response.body.slice(0, 250)}`,
            },
            { status: 401 }
          );
        }

        lastErrorMessage = `فشل النموذج (${model}) برمز HTTP ${response.status}: ${response.body.slice(0, 300)}`;

        if (
          [402, 404, 408, 429, 500, 502, 503, 504].includes(response.status)
        ) {
          continue;
        }
        break;
      }

      let data: { choices?: Array<{ message?: { content?: string } }> };
      try {
        data = JSON.parse(response.body);
      } catch {
        lastErrorMessage = `رد غير صالح من OpenRouter للنموذج (${model}): ${response.body.slice(0, 220)}`;
        continue;
      }

      const rawText = data?.choices?.[0]?.message?.content;

      if (!rawText || typeof rawText !== "string") {
        lastErrorMessage = `لم يرجع النموذج (${model}) نصاً صالحاً للتحليل.`;
        continue;
      }

      try {
        const parsed = extractJsonObject(rawText);
        const normalized = normalizeResult(parsed, model);
        return NextResponse.json(normalized);
      } catch (parseErr) {
        const detail =
          parseErr instanceof Error ? parseErr.message : String(parseErr);
        lastErrorMessage = `تعذر قراءة مخرجات النموذج (${model}) كـ JSON: ${detail}`;
        continue;
      }
    }

    return NextResponse.json(
      { error: lastErrorMessage },
      { status: lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502 }
    );
  } catch (error) {
    console.error("Customs analysis error:", error);
    const detail =
      error instanceof Error
        ? `${error.name}: ${error.message}${
            error.cause ? ` | cause: ${String(error.cause)}` : ""
          }`
        : String(error);
    return NextResponse.json(
      {
        error: `خطأ أثناء الاتصال بخدمة التحليل: ${detail}`,
      },
      { status: 500 }
    );
  }
}
