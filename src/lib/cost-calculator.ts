import { Currency } from "@/types/customs";

export interface CostCalculatorInput {
  quantity: number;
  unitPrice: number;
  currency: Currency;
  shippingCost: number;
  shippingCurrency: Currency;
  usdToMadRate: number;
  diRatePercent: number;
  tpiRatePercent: number;
  tvaRatePercent: number;
}

export interface CostBreakdown {
  quantity: number;
  productTotalMad: number;
  shippingMad: number;
  cifMad: number;
  diRatePercent: number;
  diMad: number;
  tpiRatePercent: number;
  tpiMad: number;
  tvaRatePercent: number;
  tvaBaseMad: number;
  tvaMad: number;
  totalCustomsFeesMad: number;
  grandTotalLandedMad: number;
  finalCostPerUnitMad: number;
}

export function extractRatePercent(
  numericRate: number | undefined,
  textValue: string | undefined,
  fallback: number
): number {
  if (
    typeof numericRate === "number" &&
    Number.isFinite(numericRate) &&
    numericRate >= 0
  ) {
    return numericRate;
  }
  if (typeof textValue === "string") {
    const match = textValue.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
    if (match) {
      const parsed = parseFloat(match[1]);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 200) {
        return parsed;
      }
    }
  }
  return fallback;
}

export function calculateLandedCost(input: CostCalculatorInput): CostBreakdown {
  const qty = Math.max(1, Number.isFinite(input.quantity) ? input.quantity : 1);
  const rate =
    Number.isFinite(input.usdToMadRate) && input.usdToMadRate > 0
      ? input.usdToMadRate
      : 10;

  const safeUnitPrice =
    Number.isFinite(input.unitPrice) && input.unitPrice > 0
      ? input.unitPrice
      : 0;
  const safeShipping =
    Number.isFinite(input.shippingCost) && input.shippingCost > 0
      ? input.shippingCost
      : 0;

  const unitPriceMad =
    input.currency === "USD" ? safeUnitPrice * rate : safeUnitPrice;
  const productTotalMad = unitPriceMad * qty;
  const shippingMad =
    input.shippingCurrency === "USD" ? safeShipping * rate : safeShipping;

  const cifMad = productTotalMad + shippingMad;

  const diRatePercent = Math.max(0, input.diRatePercent || 0);
  const tpiRatePercent = Math.max(0, input.tpiRatePercent || 0.25);
  const tvaRatePercent = Math.max(0, input.tvaRatePercent || 0);

  const diMad = cifMad * (diRatePercent / 100);
  const tpiMad = cifMad * (tpiRatePercent / 100);
  const tvaBaseMad = cifMad + diMad + tpiMad;
  const tvaMad = tvaBaseMad * (tvaRatePercent / 100);

  const totalCustomsFeesMad = diMad + tpiMad + tvaMad;
  const grandTotalLandedMad = cifMad + totalCustomsFeesMad;
  const finalCostPerUnitMad = grandTotalLandedMad / qty;

  return {
    quantity: qty,
    productTotalMad,
    shippingMad,
    cifMad,
    diRatePercent,
    diMad,
    tpiRatePercent,
    tpiMad,
    tvaRatePercent,
    tvaBaseMad,
    tvaMad,
    totalCustomsFeesMad,
    grandTotalLandedMad,
    finalCostPerUnitMad,
  };
}

export function formatMad(amount: number): string {
  return new Intl.NumberFormat("fr-MA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}
