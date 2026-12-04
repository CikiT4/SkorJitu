import { Link } from "react-router-dom";

export default function NotFound() {
  return <header className="page-head"><h1>Page not found</h1><p><Link to="/">Go to the home page</Link></p></header>;
}
