import type { CreditResponse, Mode } from "../types/api";

export default function SummaryCard({ data, mode }: { data: CreditResponse; mode: Mode }) {
  const { summary } = data;
  const r = summary.ratios;
  return (
    <section className="card summary" aria-labelledby="summary-title">
      <h3 id="summary-title">{mode === "self" ? "Summary" : "Analyst review signal"}</h3>
      <p className="verdict">{summary.label}</p>
      <p>{summary.message}</p>
      {r && (
        <dl className="metrics">
          <div><dt>DTI (existing debt)</dt><dd>{r.dti_pct.toFixed(2)}%</dd></div>
          <div><dt>Loan to yearly income</dt><dd>{r.loan_to_income.toFixed(2)}×</dd></div>
          <div><dt>New installment to income</dt><dd>{(r.installment_to_income * 100).toFixed(2)}%</dd></div>
          <div><dt>OJK installment ratio</dt><dd>{r.repayment_ratio_pct.toFixed(2)}%</dd></div>
        </dl>
      )}
    </section>
  );
}
