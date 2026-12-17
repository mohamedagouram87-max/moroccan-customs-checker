export type RiskStatus = "safe" | "restricted" | "prohibited";

export type ImportContext = "personal" | "commercial" | "ecommerce";

export type Currency = "MAD" | "USD";

export interface PermitCheck {
  agency: string;
  agencyCode: string;
  status: "required" | "conditional" | "not_required";
  details: string;
}

export interface TaxBreakdown {
  droitImportation: string;
  tva: string;
  taxeParafiscale: string;
  diRatePercent?: number;
  tvaRatePercent?: number;
  tpiRatePercent?: number;
  estimatedTotalRate: string;
  estimatedTotalMad: string | null;
  personalTraveler: string;
  commercialImport: string;
  ecommercePostal: string;
}

export interface CustomsAnalysisResult {
  status: RiskStatus;
  statusLabel: string;
  summary: string;
  productName: string;
  productCategory: string;
  hsCode: string;
  hsCodeDescription: string;
  permits: PermitCheck[];
  taxes: TaxBreakdown;
  actionableAdvice: string[];
  seizureRiskWarning: string | null;
  modelUsed?: string;
}

export interface CheckRequestPayload {
  images: string[];
  productDescription?: string;
  quantity?: number;
  unitPrice?: number;
  currency?: Currency;
  shippingCost?: number;
  shippingCurrency?: Currency;
  importContext?: ImportContext;
}

export interface SavedCheckInputSummary {
  productDescription?: string;
  quantity?: number;
  unitPrice?: number;
  currency?: Currency;
  shippingCost?: number;
  shippingCurrency?: Currency;
  importContext?: ImportContext;
}

export interface SavedCheck {
  id: string;
  createdAt: string;
  thumbnail: string | null;
  inputSummary: SavedCheckInputSummary;
  result: CustomsAnalysisResult;
}
