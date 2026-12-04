import type { ReactNode } from "react";
import { Footer, Navbar } from "../components/Navigation";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Navbar />
      <main id="main" className="wrap">{children}</main>
      <Footer />
    </>
  );
}
