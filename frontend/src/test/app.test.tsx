import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { formatIdr, groupDigits } from "../utils/format";

const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

async function fillCredit(user: ReturnType<typeof userEvent.setup>) {
  for (const [label, value] of [["Age", "30"], ["Employment length", "4"], ["Monthly gross income", "10000000"],
    ["Existing monthly installments", "0"], ["Late payments, last 2 years", "0"], ["Credit card utilization", "20"],
    ["Loan amount", "20000000"], ["New monthly installment", "2000000"]]) {
    await user.type(screen.getByLabelText(label), value);
  }
  for (const [label, value] of [["Marital status", "married"], ["Nationality", "indonesian"], ["Home ownership", "rent"],
    ["Loan purpose", "car"], ["Financing type", "consumptive"]]) {
    await user.selectOptions(screen.getByLabelText(label), value);
  }
}

const incomplete = {
  ojk: { rules: [], overall: "Pass", disclaimer: "x" },
  risk: { status: "unavailable", class: null, code: "model_missing", message: "lc_model_C.joblib has not been added." },
  summary: { status: "incomplete", label: "Analysis incomplete", message: "m" },
  metadata: { mode: "self", complete: false },
};

describe("format", () => {
  it("formats rupiah", () => {
    expect(groupDigits("3000000")).toBe("3.000.000");
    expect(formatIdr(1500)).toBe("Rp 1.500");
  });
});

describe("pages", () => {
  it("navigates from home", async () => {
    const user = userEvent.setup();
    at("/");
    await user.click(screen.getByRole("link", { name: "Review a borrower" }));
    expect(screen.getByRole("heading", { name: "Company risk" })).toBeInTheDocument();
  });

  it("validates before calling the API", async () => {
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    at("/self-check");
    await user.click(screen.getByRole("button", { name: "Analyze credit risk" }));
    expect(await screen.findByText("Choose marital status")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends numbers, shows loading then an incomplete result, and resets", async () => {
    let finish!: (r: Response) => void;
    const fetch = vi.fn(() => new Promise<Response>((r) => { finish = r; })); vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    at("/self-check");
    await fillCredit(user);
    expect(screen.getByLabelText("Monthly gross income")).toHaveValue("10.000.000");
    await user.click(screen.getByRole("button", { name: "Analyze credit risk" }));
    expect(await screen.findByText("Analyzing credit risk")).toBeInTheDocument();
    const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(call[0]).toContain("/analyze/self-check");
    expect(JSON.parse(call[1].body as string).monthly_income).toBe(10000000);
    finish(reply(incomplete));
    expect(await screen.findByText("Model unavailable")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset form" }));
    expect(screen.queryByText("Model unavailable")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Age")).toHaveValue("");
  });

  it("reports an unreachable backend", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("x"))));
    const user = userEvent.setup();
    at("/self-check");
    await fillCredit(user);
    await user.click(screen.getByRole("button", { name: "Analyze credit risk" }));
    expect(await screen.findByText(/cannot be reached/)).toBeInTheDocument();
  });

  it("fills fraud examples without analyzing, and disables analysis without a model", async () => {
    const fetch = vi.fn(async () => reply({ available: false, code: "model_missing", message: "No model." }));
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    at("/transaction-risk");
    await screen.findByText(/Fraud analysis is unavailable/);
    await user.click(screen.getByRole("button", { name: "Fill legitimate example" }));
    expect(screen.getByLabelText("IP country")).toHaveValue("ID");
    await user.click(screen.getByRole("button", { name: "Fill fraud example" }));
    expect(screen.getByLabelText("IP country")).toHaveValue("NL");
    expect(screen.getByText(/synthetic fraud example/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Analyze transaction" })).toBeDisabled();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  });

  it("shows the methodology empty state", () => {
    at("/methodology");
    expect(screen.getAllByText("Methodology data not uploaded yet.").length).toBeGreaterThan(0);
  });
});
