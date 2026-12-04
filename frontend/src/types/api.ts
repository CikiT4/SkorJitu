export type Mode = "self" | "company";
export type RuleStatus = "Pass" | "Fail" | "Not Applied" | "Outside Scope";

export interface OjkRule {
  key: string; rule: string; actual: string; threshold: string; status: RuleStatus;
  reference: string; reason: string | null; note: string | null;
  ratio_pct?: number; limit_pct?: number;
}
export interface Factor { feature: string; value: number | string; contribution: number; direction: "raises" | "lowers" | "neutral" }
export interface RangeItem { feature: string; value: number; min: number; max: number }
export type Risk =
  | { status: "available"; class: "Low" | "Medium" | "High";
      out_of_range: { status: "checked" | "unavailable"; items: RangeItem[] };
      explanation: { status: "available" | "unavailable"; factors: Factor[]; note: string; message?: string } }
  | { status: "unavailable"; class: null; code: string; message: string };
export interface CreditResponse {
  ojk: { rules: OjkRule[]; overall: string; disclaimer: string };
  risk: Risk;
  summary: {
    status: string; label: string; message: string;
    ratios?: { dti_pct: number; loan_to_income: number; installment_to_income: number; repayment_ratio_pct: number };
  };
  metadata: { mode: Mode; complete: boolean };
}
export interface ModelStatus { available: boolean; code: string; message: string }
export interface FraudResponse {
  prediction: { label: string; raw_class: string; risk_class: string | null; note: string };
  risk_indicators: { source: string; text: string }[];
  explanation: { status: "available" | "unavailable"; factors: { feature: string; contribution: number }[]; toward_class?: string; note?: string; message?: string };
  metadata: { model_status: string; summary: { amount: number; currency: string; channel: string; transaction_country: string; card_type: string } };
}
