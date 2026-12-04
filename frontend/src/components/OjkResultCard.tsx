import type { CreditResponse } from "../types/api";
import RatioRuler from "./RatioRuler";

export default function OjkResultCard({ ojk }: { ojk: CreditResponse["ojk"] }) {
  return (
    <section className="card" aria-labelledby="ojk-title">
      <h3 id="ojk-title">OJK rule checks</h3>
      <ul className="rules">{ojk.rules.map((r) => (
        <li key={r.key}>
          <div className="rule-head"><strong>{r.rule}</strong><span className={`status status-${r.status.split(" ")[0].toLowerCase()}`}>{r.status}</span></div>
          <dl><div><dt>Your value</dt><dd>{r.actual}</dd></div><div><dt>Requirement</dt><dd>{r.threshold}</dd></div></dl>
          {r.ratio_pct !== undefined && <RatioRuler ratio={r.ratio_pct} limit={r.limit_pct} applied={r.status === "Pass" || r.status === "Fail"} />}
          {r.reason && <p className="reason">{r.reason}</p>}
          {r.note && <p className="note">{r.note}</p>}
          <p className="note">{r.reference}</p>
        </li>
      ))}</ul>
      <p className="note">{ojk.disclaimer}</p>
    </section>
  );
}
