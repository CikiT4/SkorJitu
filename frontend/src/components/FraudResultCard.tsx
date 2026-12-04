import type { FraudResponse } from "../types/api";

export default function FraudResultCard({ data }: { data: FraudResponse }) {
  const { prediction, explanation, risk_indicators, metadata } = data;
  const s = metadata.summary;
  return (
    <section className="card" aria-labelledby="fraud-title">
      <h3 id="fraud-title">Model indication</h3>
      <p className="verdict">Predicted class: {prediction.label}</p>
      <p>{prediction.note}</p>
      <p className="note">Risk classification: {prediction.risk_class ?? "not provided by this model"}. Model status: {metadata.model_status}.</p>
      <h4>Transaction summary</h4>
      <p>{s.currency} {s.amount.toLocaleString("en-US")} by {s.card_type} card, {s.channel} channel, in {s.transaction_country}.</p>
      <h4>Observations from your input</h4>
      <p className="note">These restate what you entered. They are not model output or scores.</p>
      {risk_indicators.length ? <ul>{risk_indicators.map((r) => <li key={r.text}>{r.text}</li>)}</ul> : <p>No differences to point out.</p>}
      <h4>Model explanation</h4>
      {explanation.status === "available" ? (
        <>
          <p className="note">Positive values push toward class {explanation.toward_class}.</p>
          <ul>{explanation.factors.map((f) => <li key={f.feature}>{f.feature}: {f.contribution > 0 ? "+" : ""}{f.contribution}</li>)}</ul>
          <p className="note">{explanation.note}</p>
        </>
      ) : <p>{explanation.message}</p>}
    </section>
  );
}
