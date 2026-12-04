import type { Mode, Risk } from "../types/api";
import { featureLabel, featureValue } from "../utils/format";
import ShapChart from "./ShapChart";

const SHORT: Record<string, string> = {
  loan_to_income: "Loan to income", installment_to_income: "Installment to income", dti: "DTI",
  revol_util: "Card utilization", emp_length: "Employment", delinq_2yrs: "Late payments",
  home_ownership: "Home ownership", purpose: "Loan purpose",
};

export default function MlResultCard({ risk, mode }: { risk: Risk; mode: Mode }) {
  return (
    <section className="card" aria-labelledby="ml-title">
      <h3 id="ml-title">Machine learning result</h3>
      {risk.status === "unavailable" ? (
        <div className="unavailable">
          <p className="verdict muted">Model unavailable</p>
          <p>{risk.message} No prediction was made.</p>
        </div>
      ) : (
        <>
          <p className={`verdict level-${risk.class.toLowerCase()}`}>{risk.class} risk</p>
          {risk.out_of_range.status === "unavailable" && <p className="note">Training ranges are not available, so inputs were not range-checked.</p>}
          {risk.out_of_range.items.length > 0 && (
            <div className="warning" role="alert">
              <p><strong>Some values are outside the training data.</strong> The result may be less reliable.</p>
              <ul>{risk.out_of_range.items.map((i) => (
                <li key={i.feature}>{featureLabel(i.feature)}: {featureValue(i.feature, i.value)} (training range {featureValue(i.feature, i.min)} to {featureValue(i.feature, i.max)})</li>
              ))}</ul>
            </div>
          )}
          <h4>What influenced this result</h4>
          {risk.explanation.status === "unavailable" ? (
            <p>Explanation unavailable. {risk.explanation.message}</p>
          ) : (
            <>
              {mode === "company" && <ShapChart data={risk.explanation.factors.map((f) => ({ name: SHORT[f.feature] ?? f.feature, contribution: f.contribution }))} />}
              <ul className="factors">{risk.explanation.factors.map((f) => (
                <li key={f.feature}>
                  <span><strong>{featureLabel(f.feature)}</strong><small>Your value: {featureValue(f.feature, f.value)}</small></span>
                  <span className={`direction ${f.direction}`}>
                    {f.direction === "neutral" ? "No effect" : `${f.direction === "raises" ? "Raises" : "Lowers"} risk signal`}
                    {mode === "company" && <small>{f.contribution > 0 ? "+" : ""}{f.contribution}</small>}
                  </span>
                </li>
              ))}</ul>
            </>
          )}
          <p className="note">{risk.explanation.note}</p>
        </>
      )}
    </section>
  );
}
