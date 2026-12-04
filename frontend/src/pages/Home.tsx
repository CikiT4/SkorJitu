import { Link } from "react-router-dom";
import { DisclaimerBanner } from "../components/Feedback";
import RatioRuler from "../components/RatioRuler";

const MODULES = [
  { to: "/self-check", title: "Self check", text: "Simulate your own credit risk and see the two or three factors that shaped the model signal.", action: "Start a self check" },
  { to: "/company-risk", title: "Company risk", text: "Review one borrower with ratios, rule checks, up to six model factors and analyst signals.", action: "Review a borrower" },
  { to: "/transaction-risk", title: "Transaction risk", text: "Check one card transaction with a separate fraud model. Synthetic examples are included.", action: "Check a transaction" },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <h1>See what raises a risk signal, and how far to trust it</h1>
          <p>SkorJitu assesses financial risk in two separate ways: credit risk for a loan, and fraud patterns in a card transaction. Credit results pair a machine learning signal with three rule checks, shown side by side.</p>
          <Link className="button primary" to="/self-check">Start a self check</Link>
        </div>
        <div className="hero-rule">
          <h2>One rule you can check by hand</h2>
          <p>For consumptive financing from 2026, all monthly installments together should be at most 30% of monthly gross income.</p>
          <RatioRuler />
          <p className="note">SEOJK 19/SEOJK.06/2025, Roman XIII Number 2. Monthly calculation is an interpretation.</p>
        </div>
      </section>
      <ul className="modules">{MODULES.map((m) => (
        <li key={m.to}><h2>{m.title}</h2><p>{m.text}</p><Link className="button" to={m.to}>{m.action}</Link></li>
      ))}</ul>
      <DisclaimerBanner>SkorJitu is an experimental financial risk assessment platform. It is not a licensed lending provider. It does not distribute loans or make final credit decisions.</DisclaimerBanner>
      <p className="links"><Link to="/methodology">Read the methodology</Link><Link to="/about">About and disclaimer</Link></p>
    </>
  );
}
