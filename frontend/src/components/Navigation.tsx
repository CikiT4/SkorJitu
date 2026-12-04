import { Link, NavLink } from "react-router-dom";

const LINKS = [["/self-check", "Self check"], ["/company-risk", "Company risk"], ["/transaction-risk", "Transaction risk"], ["/methodology", "Methodology"], ["/about", "About"]];

export const Navbar = () => (
  <header className="navbar">
    <div className="wrap navbar-row">
      <Link to="/" className="brand">SkorJitu</Link>
      <nav aria-label="Main">{LINKS.map(([to, text]) => <NavLink key={to} to={to}>{text}</NavLink>)}</nav>
    </div>
  </header>
);

export const Footer = () => (
  <footer className="footer">
    <div className="wrap">
      <p>SkorJitu is an experimental financial risk assessment platform. It is not a licensed lending provider. It does not distribute loans or make final credit decisions.</p>
      <p><Link to="/methodology">Model and methodology</Link> <Link to="/about">About and disclaimer</Link></p>
    </div>
  </footer>
);
