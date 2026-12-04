import { Route, Routes } from "react-router-dom";
import Layout from "./layouts/Layout";
import About from "./pages/About";
import CreditPage from "./pages/CreditPage";
import Home from "./pages/Home";
import Methodology from "./pages/Methodology";
import NotFound from "./pages/NotFound";
import TransactionPage from "./pages/TransactionPage";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/self-check" element={<CreditPage key="self" mode="self" />} />
        <Route path="/company-risk" element={<CreditPage key="company" mode="company" />} />
        <Route path="/transaction-risk" element={<TransactionPage />} />
        <Route path="/methodology" element={<Methodology />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
