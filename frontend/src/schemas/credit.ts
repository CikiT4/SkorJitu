import { z } from "zod";

const choice = (values: [string, ...string[]], message: string) => z.enum(values, { errorMap: () => ({ message }) });
const whole = (message: string, max: number) =>
  z.string().trim().regex(/^\d+$/, message).refine((v) => Number(v) <= max, `Enter ${max} or less`);
const money = (message: string, allowZero = false) =>
  z.string().regex(/^\d+$/, message)
    .refine((v) => allowZero || Number(v) > 0, "Must be more than Rp 0")
    .refine((v) => Number(v) <= 1e15, "Amount is too large");

export const PURPOSES = [
  ["small_business", "Small business"], ["car", "Car"], ["medical", "Medical"], ["moving", "Moving"],
  ["vacation", "Vacation"], ["wedding", "Wedding"], ["home_improvement", "Home improvement"],
  ["major_purchase", "Major purchase"], ["debt_consolidation", "Debt consolidation"],
  ["credit_card", "Credit card"], ["other", "Other"],
] as const;

export const creditSchema = z.object({
  age: whole("Enter age as a whole number", 130),
  marital_status: choice(["married", "unmarried"], "Choose marital status"),
  nationality: choice(["indonesian", "non_indonesian"], "Choose nationality"),
  monthly_income: money("Enter monthly gross income"),
  existing_installments: money("Enter existing installments, or 0", true),
  loan_amount: money("Enter the loan amount"),
  new_installment: money("Enter the new monthly installment"),
  financing_type: choice(["consumptive", "productive", "not_determined"], "Choose financing type"),
  loan_purpose: choice(PURPOSES.map((p) => p[0]) as unknown as [string, ...string[]], "Choose a loan purpose"),
  employment_length: whole("Enter years employed as a whole number", 80),
  home_ownership: choice(["own", "mortgage", "rent"], "Choose home ownership"),
  delinquencies_2y: whole("Enter a whole number, or 0", 1000),
  card_utilization: z.string().trim()
    .regex(/^\d+(\.\d+)?$/, "Enter a percentage from 0 to 100")
    .refine((v) => Number(v) <= 100, "Enter a percentage from 0 to 100"),
});
export type CreditForm = Record<keyof z.infer<typeof creditSchema>, string>;

export const emptyCredit = Object.fromEntries(Object.keys(creditSchema.shape).map((k) => [k, ""])) as CreditForm;

const NUMERIC = ["age", "monthly_income", "existing_installments", "loan_amount", "new_installment",
  "employment_length", "delinquencies_2y", "card_utilization"] as const;
export function toCreditPayload(form: CreditForm) {
  const out: Record<string, string | number> = { ...form };
  for (const key of NUMERIC) out[key] = Number(form[key]);
  return out;
}
