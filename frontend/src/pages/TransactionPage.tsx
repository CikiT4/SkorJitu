import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { DisclaimerBanner, ErrorMessage, LoadingState } from "../components/Feedback";
import { SelectField, TextField } from "../components/Fields";
import FraudResultCard from "../components/FraudResultCard";
import { useAnalysis } from "../hooks/useAnalysis";
import { COUNTRIES, CURRENCIES, emptyTransaction, FRAUD_EXAMPLE, LEGITIMATE_EXAMPLE, toTransactionPayload, transactionSchema, type TransactionForm } from "../schemas/transaction";
import { analyzeTransaction, fraudStatus } from "../services/api";
import type { FraudResponse, ModelStatus } from "../types/api";

export default function TransactionPage() {
  const { register, handleSubmit, reset, formState: { errors } } =
    useForm<TransactionForm>({ resolver: zodResolver(transactionSchema), defaultValues: emptyTransaction });
  const { result, error, loading, run, clear } = useAnalysis<FraudResponse>();
  const [status, setStatus] = useState<ModelStatus | null>(null);
  const [example, setExample] = useState<string | null>(null);

  const check = useCallback(() => {
    setStatus(null);
    fraudStatus().then(setStatus).catch((e: Error) => setStatus({ available: false, code: "backend", message: e.message }));
  }, []);
  useEffect(check, [check]);

  const fill = (values: TransactionForm, name: string | null) => { reset(values); setExample(name); clear(); };
  const err = (k: keyof TransactionForm) => errors[k]?.message;
  const field = (k: keyof TransactionForm) => ({ error: err(k), ...register(k) });

  return (
    <>
      <header className="page-head">
        <h1>Transaction risk</h1>
        <p>Check one card transaction for patterns a fraud model may flag. A flag is an indication, not proof.</p>
      </header>
      <DisclaimerBanner>Never enter a card number, CVV, PIN, password or OTP. Use a made-up token or leave the reference empty.</DisclaimerBanner>

      {status && !status.available && (
        <div className="warning" role="status">
          <p><strong>Fraud analysis is unavailable.</strong> {status.message} You can still fill in the form and try the examples.</p>
          <button type="button" className="button" onClick={check}>Check again</button>
        </div>
      )}

      <div className="examples">
        <span>Try it with synthetic data:</span>
        <button type="button" className="button" onClick={() => fill(LEGITIMATE_EXAMPLE, "legitimate")}>Fill legitimate example</button>
        <button type="button" className="button" onClick={() => fill(FRAUD_EXAMPLE, "fraud")}>Fill fraud example</button>
      </div>
      {example && <p className="synthetic" role="status">The form holds a synthetic {example} example. It is invented test data, and no analysis has run until you select Analyze transaction.</p>}

      <form className="panel" noValidate onSubmit={handleSubmit((v) => run(() => analyzeTransaction(toTransactionPayload(v))))}>
        <div className="columns">
          <fieldset><legend>Card information</legend>
            <SelectField label="Card type" {...field("card_type")} options={[["credit", "Credit"], ["debit", "Debit"], ["prepaid", "Prepaid"]]} />
            <SelectField label="Card entry mode" tip="How the card details were read." {...field("card_entry_mode")} options={[["chip", "Chip"], ["contactless", "Contactless"], ["swipe", "Swipe"], ["manual", "Typed manually"], ["online_token", "Saved online token"]]} />
            <SelectField label="Card present" tip="Was the physical card used?" {...field("card_present")} options={[["yes", "Yes"], ["no", "No"]]} />
            <SelectField label="Issuer country" {...field("issuer_country")} options={COUNTRIES} />
            <TextField label="Tokenized card reference (optional)" placeholder="tok_demo_4821" tip="A made-up or tokenized ID. Never a card number." {...field("card_token")} />
          </fieldset>
          <fieldset><legend>Location information</legend>
            <SelectField label="Transaction country" {...field("transaction_country")} options={COUNTRIES} />
            <SelectField label="IP country" {...field("ip_country")} options={COUNTRIES} />
            <SelectField label="Transaction channel" {...field("channel")} options={[["pos", "Point of sale"], ["online", "Online"], ["mobile", "Mobile app"], ["atm", "ATM"]]} />
            <TextField label="Distance from previous (optional)" suffix="km" inputMode="decimal" {...field("distance_km")} />
          </fieldset>
          <fieldset><legend>Transaction history</legend>
            <TextField label="Transaction amount" inputMode="decimal" tip="Digits only, with a dot for decimals." {...field("amount")} />
            <SelectField label="Currency" {...field("currency")} options={CURRENCIES.map((c) => [c, c] as const)} />
            <TextField label="Merchant category (optional)" {...field("merchant_category")} />
            <TextField label="Transaction time" type="datetime-local" {...field("transaction_time")} />
            <TextField label="Transactions in last 24 hours" inputMode="numeric" {...field("transactions_24h")} />
            <TextField label="Average transaction amount" inputMode="decimal" tip="Same currency as the amount above." {...field("average_amount")} />
            <TextField label="Minutes since previous transaction" inputMode="decimal" {...field("minutes_since_previous")} />
            <TextField label="Failed attempts in last 24 hours" inputMode="numeric" {...field("failed_attempts_24h")} />
          </fieldset>
        </div>
        <div className="actions">
          <button type="submit" className="button primary" disabled={loading || !status?.available} aria-describedby="analyze-why">Analyze transaction</button>
          <button type="button" className="button" onClick={() => fill(emptyTransaction, null)}>Reset form</button>
          <span id="analyze-why" className="note">{status === null ? "Checking the fraud model." : status.available ? "" : "Disabled until a fraud model is available."}</span>
        </div>
      </form>

      {loading && <LoadingState text="Analyzing transaction" />}
      {error && <ErrorMessage error={error} />}
      {result && (
        <div className="results">
          <FraudResultCard data={result} />
          <button type="button" className="button" onClick={() => { clear(); window.scrollTo({ top: 0 }); }}>Analyze again</button>
        </div>
      )}
    </>
  );
}
