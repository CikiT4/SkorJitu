import { useState } from "react";
import { ApiError } from "../services/api";

/** Results live in component state only. Nothing is persisted. */
export function useAnalysis<T>() {
  const [result, setResult] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(call: () => Promise<T>) {
    setLoading(true); setError(null); setResult(null);
    try { setResult(await call()); }
    catch (e) { setError(e instanceof ApiError ? e : new ApiError("Something went wrong. Try again.")); }
    finally { setLoading(false); }
  }
  const clear = () => { setResult(null); setError(null); };
  return { result, error, loading, run, clear };
}
