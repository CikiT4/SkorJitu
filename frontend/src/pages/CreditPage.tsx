import { useEffect, useRef } from "react";
import CreditFormView from "../components/CreditFormView";
import { DisclaimerBanner, ErrorMessage, LoadingState } from "../components/Feedback";
import MlResultCard from "../components/MlResultCard";
import OjkResultCard from "../components/OjkResultCard";
import SummaryCard from "../components/SummaryCard";
import { useAnalysis } from "../hooks/useAnalysis";
import { toCreditPayload } from "../schemas/credit";
import { analyzeCredit } from "../services/api";
import type { CreditResponse, Mode } from "../types/api";

export default function CreditPage({ mode }: { mode: Mode }) {
  const { result, error, loading, run, clear } = useAnalysis<CreditResponse>();
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result) resultRef.current?.focus(); }, [result]);

  return (
    <>
      <header className="page-head">
        <h1>{mode === "self" ? "Self check" : "Company risk"}</h1>
        <p>{mode === "self"
          ? "Simulate the credit risk of one loan and see the main factors behind the model signal."
          : "Review one borrower in more detail, with ratios, rule checks and model factors."}</p>
      </header>
      {mode === "company"
        ? <DisclaimerBanner>The model was trained on US and Taiwan datasets. It has not been validated on Indonesian credit portfolios. Do not use it as the sole basis for credit decisions.</DisclaimerBanner>
        : <DisclaimerBanner>This is a simulation, not a lending decision. What you enter is not verified or saved.</DisclaimerBanner>}

      <CreditFormView loading={loading} onReset={clear} onSubmit={(v) => run(() => analyzeCredit(mode, toCreditPayload(v)))} />
      {loading && <LoadingState text="Analyzing credit risk" />}
      {error && <ErrorMessage error={error} />}
      {result && (
        <div className="results" ref={resultRef} tabIndex={-1}>
          <h2>{result.metadata.complete ? "Results" : "Results (incomplete)"}</h2>
          <SummaryCard data={result} mode={mode} />
          <div className="result-columns">
            <MlResultCard risk={result.risk} mode={mode} />
            <OjkResultCard ojk={result.ojk} />
          </div>
          <button type="button" className="button" onClick={() => { clear(); window.scrollTo({ top: 0 }); }}>Analyze again</button>
        </div>
      )}
    </>
  );
}
