const SECTIONS: [string, string[]][] = [
  ["What SkorJitu is", ["An experimental platform with three independent modules: a credit self check, a company credit review and transaction fraud detection."]],
  ["Why it exists", ["To make credit risk analysis and fraud detection more accessible, understandable and transparent: to help people see what may affect their credit risk, support analysts reviewing borrower indicators, and show how machine learning can flag potentially fraudulent transactions."]],
  ["SDG 8: decent work and economic growth", ["Clearer risk information can support more responsible access to financial services."]],
  ["SDG 10: reduced inequalities", ["Explaining results in plain language can narrow the information gap between lenders and borrowers. This project has not measured that effect."]],
  ["Fairness", ["Models can reflect bias in their training data. Fields such as home ownership or employment length may act as proxies for social circumstances. SkorJitu has not been shown to be fair across Indonesian population groups."]],
  ["Data privacy", ["There is no database, account or analysis history. Inputs are processed in memory and are not stored or logged by the application. No external analytics are used.", "Entered data is not independently verified."]],
  ["SHAP limitations", ["SHAP describes statistical contribution to model prediction. It does not prove causation."]],
  ["Regulatory references", ["SEOJK 19/SEOJK.06/2025: Roman IX Number 6 Letters a and b, and Roman XIII Number 2. Only these three checks are run, which is not full OJK compliance."]],
  ["Legal limitations", ["SkorJitu is not a licensed LPBBTI provider and does not distribute loans.", "Predictions are simulations, not final credit decisions.", "A fraud flag is an indication, not proof that fraud occurred."]],
  ["Experimental model limitations", ["The credit model was trained on US and Taiwan datasets and has not been validated on Indonesian credit portfolios."]],
];

export default function About() {
  return (
    <>
      <header className="page-head"><h1>About and disclaimer</h1></header>
      <div className="prose">{SECTIONS.map(([title, paragraphs]) => (
        <section key={title}><h2>{title}</h2>{paragraphs.map((p) => <p key={p}>{p}</p>)}</section>
      ))}</div>
    </>
  );
}
