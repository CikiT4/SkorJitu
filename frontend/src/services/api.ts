import type { CreditResponse, FraudResponse, Mode, ModelStatus } from "../types/api";

const BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(message: string, public fields: { field: string; message: string }[] = []) {
    super(message);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}/api/v1${path}`, body === undefined ? undefined : {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("The analysis server cannot be reached. Start the backend, then try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(data?.error?.message ?? "The analysis could not be completed. Try again.", data?.error?.fields ?? []);
  }
  return data as T;
}

export const analyzeCredit = (mode: Mode, payload: unknown) =>
  request<CreditResponse>(mode === "self" ? "/analyze/self-check" : "/analyze/company-risk", payload);
export const analyzeTransaction = (payload: unknown) => request<FraudResponse>("/analyze/transaction", payload);
export const fraudStatus = () => request<ModelStatus>("/transaction/model-status");
