import { image, table } from "./methodologyAssets";

const MISSING = "Methodology data not uploaded yet.";

function DataTable({ title, file }: { title: string; file: string }) {
  const data = table(file);
  const valid = data && Array.isArray(data.columns) && Array.isArray(data.rows);
  return (
    <section className="method">
      <h3>{title}</h3>
      {valid ? (
        <div className="scroll"><table>
          <thead><tr>{data.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{data.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
        </table></div>
      ) : <p className="empty">{MISSING}</p>}
      {valid && data.note && <p className="note">{data.note}</p>}
    </section>
  );
}

function Chart({ title, file }: { title: string; file: string }) {
  const src = image(file);
  return (
    <section className="method">
      <h3>{title}</h3>
      {src ? <img src={src} alt={title} /> : <p className="empty">{MISSING}</p>}
    </section>
  );
}

export default function Methodology() {
  return (
    <>
      <header className="page-head">
        <h1>Model and methodology</h1>
        <p>Figures on this page come only from files exported by the training notebook.</p>
      </header>
      <h2>Credit risk</h2>
      <DataTable title="Model comparison: A, B and C (ROC-AUC, PR-AUC, Brier score)" file="credit/model_comparison.json" />
      <div className="gallery">
        <Chart title="ROC curve" file="credit/roc_curve.png" />
        <Chart title="Precision-recall curve" file="credit/pr_curve.png" />
        <Chart title="Calibration curve" file="credit/calibration_curve.png" />
        <Chart title="Global SHAP" file="credit/global_shap.png" />
        <Chart title="Test default rate by category" file="credit/default_rate_by_category.png" />
      </div>
      <DataTable title="ML and OJK cross table" file="credit/ml_ojk_cross.json" />
      <DataTable title="Taiwan evaluation" file="credit/taiwan_evaluation.json" />
      <section className="method">
        <h3>Target definitions differ</h3>
        <ul>
          <li><strong>Charged Off</strong>: the loan status used as a default label.</li>
          <li><strong>Next-month Taiwan default</strong>: default in the following month in the Taiwan data.</li>
          <li><strong>OJK NPL greater than 90 days</strong>: payment overdue by more than 90 days.</li>
        </ul>
        <p>These are not equivalent, so results do not transfer directly between them.</p>
      </section>
      <DataTable title="Target definition comparison" file="credit/target_comparison.json" />
      <DataTable title="TWP90 sensitivity scenarios (scenarios, not observed results)" file="credit/twp90_scenarios.json" />
      <section className="method">
        <h3>OJK regulatory table</h3>
        <div className="scroll"><table>
          <thead><tr><th scope="col">Check</th><th scope="col">Requirement</th><th scope="col">SEOJK 19/SEOJK.06/2025</th></tr></thead>
          <tbody>
            <tr><td>Age</td><td>At least 18, or married (Indonesian citizens)</td><td>Roman IX Number 6 Letter a</td></tr>
            <tr><td>Income</td><td>At least Rp 3.000.000 gross per month (Indonesian citizens)</td><td>Roman IX Number 6 Letter b</td></tr>
            <tr><td>Installment ratio</td><td>At most 30% from 2026, consumptive financing</td><td>Roman XIII Number 2</td></tr>
          </tbody>
        </table></div>
        <p><strong>The OJK rule layer acts as a regulatory safeguard. It does not improve model generalization.</strong></p>
      </section>
      <section className="method">
        <h3>Model limitations</h3>
        <ul>
          <li>Trained on US and Taiwan datasets and not validated on Indonesian credit portfolios.</li>
          <li>Inputs are entered by the user and not verified.</li>
          <li>Values outside the training ranges may give unreliable results.</li>
          <li>SHAP shows statistical contribution, not cause.</li>
        </ul>
      </section>
      <h2>Fraud detection</h2>
      <p>The fraud model is separate from the credit model and has its own evaluation. OJK rules are not used here.</p>
      <DataTable title="Fraud model evaluation" file="fraud/evaluation.json" />
    </>
  );
}
