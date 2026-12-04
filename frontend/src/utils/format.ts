export const digitsOnly = (v: string) => v.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
export const groupDigits = (v: string) => digitsOnly(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const formatIdr = (v: number) => `Rp ${groupDigits(String(Math.round(v)))}`;

export const FEATURE_LABELS: Record<string, string> = {
  loan_to_income: "Loan amount compared with yearly income",
  installment_to_income: "New installment compared with monthly income",
  dti: "Existing installments compared with income (DTI)",
  revol_util: "Credit card utilization",
  emp_length: "Employment length",
  delinq_2yrs: "Late payments in the last 2 years",
  home_ownership: "Home ownership",
  purpose: "Loan purpose",
};
export const featureLabel = (f: string) => FEATURE_LABELS[f] ?? f;

export function featureValue(feature: string, value: number | string): string {
  if (typeof value === "string") return value.replace(/_/g, " ").toLowerCase();
  if (feature === "loan_to_income" || feature === "installment_to_income") return `${(value * 100).toFixed(1)}%`;
  if (feature === "dti" || feature === "revol_util") return `${value.toFixed(1)}%`;
  if (feature === "emp_length") return `${value} years`;
  return String(value);
}
