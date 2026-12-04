import { z } from "zod";

const pick = (message: string) => z.string().min(1, message);
const num = (message: string, positive = false) =>
  z.string().trim().regex(/^\d+(\.\d+)?$/, message).refine((v) => !positive || Number(v) > 0, "Must be more than 0");
const count = z.string().trim().regex(/^\d+$/, "Enter a whole number, or 0").refine((v) => Number(v) <= 100000, "Number is too large");

export const COUNTRIES = [["ID", "Indonesia"], ["SG", "Singapore"], ["MY", "Malaysia"], ["TH", "Thailand"],
  ["PH", "Philippines"], ["VN", "Vietnam"], ["AU", "Australia"], ["JP", "Japan"], ["CN", "China"],
  ["IN", "India"], ["GB", "United Kingdom"], ["US", "United States"], ["NL", "Netherlands"], ["AE", "United Arab Emirates"]] as const;
export const CURRENCIES = ["IDR", "SGD", "MYR", "THB", "USD", "EUR", "GBP", "JPY", "AUD"] as const;

export const transactionSchema = z.object({
  card_type: pick("Choose a card type"),
  card_entry_mode: pick("Choose an entry mode"),
  card_present: pick("Choose whether the card was present"),
  issuer_country: pick("Choose the issuer country"),
  card_token: z.string().trim().refine(
    (v) => v === "" || (/^tok_[A-Za-z0-9_]{4,40}$/.test(v) && v.replace(/\D/g, "").length < 12),
    "Use a token such as tok_demo_4821. Never enter a card number."),
  transaction_country: pick("Choose the transaction country"),
  ip_country: pick("Choose the IP country"),
  channel: pick("Choose a channel"),
  distance_km: z.string().trim().regex(/^(\d+(\.\d+)?)?$/, "Enter kilometres, or leave empty")
    .refine((v) => Number(v) <= 40100, "Distance is too large"),
  amount: num("Enter the amount", true),
  currency: pick("Choose a currency"),
  merchant_category: z.string().max(60, "Use 60 characters or fewer").regex(/^[A-Za-z _&-]*$/, "Use letters and spaces only"),
  transaction_time: pick("Enter the date and time"),
  transactions_24h: count,
  average_amount: num("Enter the average amount, or 0"),
  minutes_since_previous: num("Enter minutes, or 0").refine((v) => Number(v) <= 5300000, "Number is too large"),
  failed_attempts_24h: count,
});
export type TransactionForm = z.infer<typeof transactionSchema>;
export const emptyTransaction = Object.fromEntries(Object.keys(transactionSchema.shape).map((k) => [k, ""])) as TransactionForm;

/** Synthetic test data. They only fill the form; they carry no prediction. */
export const LEGITIMATE_EXAMPLE: TransactionForm = {
  card_type: "debit", card_entry_mode: "chip", card_present: "yes", issuer_country: "ID", card_token: "tok_synthetic_a",
  transaction_country: "ID", ip_country: "ID", channel: "pos", distance_km: "3",
  amount: "185000", currency: "IDR", merchant_category: "Groceries", transaction_time: "2026-01-14T13:20",
  transactions_24h: "2", average_amount: "210000", minutes_since_previous: "310", failed_attempts_24h: "0",
};
export const FRAUD_EXAMPLE: TransactionForm = {
  card_type: "credit", card_entry_mode: "manual", card_present: "no", issuer_country: "ID", card_token: "tok_synthetic_b",
  transaction_country: "US", ip_country: "NL", channel: "online", distance_km: "14500",
  amount: "18750000", currency: "IDR", merchant_category: "Electronics", transaction_time: "2026-01-15T03:07",
  transactions_24h: "14", average_amount: "240000", minutes_since_previous: "2", failed_attempts_24h: "6",
};

export function toTransactionPayload(f: TransactionForm) {
  return {
    ...f,
    card_present: f.card_present === "yes",
    card_token: f.card_token || null,
    merchant_category: f.merchant_category || null,
    distance_km: f.distance_km === "" ? null : Number(f.distance_km),
    amount: Number(f.amount), average_amount: Number(f.average_amount),
    transactions_24h: Number(f.transactions_24h), failed_attempts_24h: Number(f.failed_attempts_24h),
    minutes_since_previous: Number(f.minutes_since_previous),
  };
}
