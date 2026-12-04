import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { creditSchema, emptyCredit, PURPOSES, type CreditForm } from "../schemas/credit";
import { CurrencyInput, SelectField, TextField } from "./Fields";

export default function CreditFormView({ onSubmit, onReset, loading }:
  { onSubmit: (v: CreditForm) => void; onReset: () => void; loading: boolean }) {
  const { register, control, handleSubmit, reset, formState: { errors } } =
    useForm<CreditForm>({ resolver: zodResolver(creditSchema), defaultValues: emptyCredit });
  const err = (k: keyof CreditForm) => errors[k]?.message;

  const money = (name: keyof CreditForm, label: string, tip: string) => (
    <Controller name={name} control={control} render={({ field }) =>
      <CurrencyInput label={label} tip={tip} error={err(name)} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />
  );

  return (
    <form className="panel" onSubmit={handleSubmit(onSubmit)} noValidate>
      <fieldset><legend>Borrower</legend><div className="grid">
        <TextField label="Age" inputMode="numeric" suffix="years" tip="Age in whole years." error={err("age")} {...register("age")} />
        <SelectField label="Marital status" tip="Used by the OJK age check." error={err("marital_status")} {...register("marital_status")} options={[["married", "Married"], ["unmarried", "Unmarried"]]} />
        <SelectField label="Nationality" tip="Some OJK checks apply to Indonesian citizens only." error={err("nationality")} {...register("nationality")} options={[["indonesian", "Indonesian citizen"], ["non_indonesian", "Non-Indonesian citizen"]]} />
        <TextField label="Employment length" inputMode="numeric" suffix="years" tip="Values above 10 are treated as 10 by the model." error={err("employment_length")} {...register("employment_length")} />
        <SelectField label="Home ownership" tip="Your current housing arrangement." error={err("home_ownership")} {...register("home_ownership")} options={[["own", "Own"], ["mortgage", "Mortgage"], ["rent", "Rent"]]} />
      </div></fieldset>

      <fieldset><legend>Income and existing debt</legend><div className="grid">
        {money("monthly_income", "Monthly gross income", "Income before tax and deductions. It is not verified.")}
        {money("existing_installments", "Existing monthly installments", "Total paid each month to all creditors. Enter 0 if none.")}
        <TextField label="Late payments, last 2 years" inputMode="numeric" tip="Number of late payments in the last 2 years." error={err("delinquencies_2y")} {...register("delinquencies_2y")} />
        <TextField label="Credit card utilization" inputMode="decimal" suffix="%" tip="Card balance divided by card limit. Enter 0 if you have no card." error={err("card_utilization")} {...register("card_utilization")} />
      </div></fieldset>

      <fieldset><legend>New financing</legend><div className="grid">
        {money("loan_amount", "Loan amount", "Total amount you want to borrow.")}
        {money("new_installment", "New monthly installment", "Monthly payment for this new loan, including principal and charges.")}
        <SelectField label="Loan purpose" tip="Main use of the money." error={err("loan_purpose")} {...register("loan_purpose")} options={PURPOSES} />
        <SelectField label="Financing type" tip="Consumptive is for personal use. Productive supports a business. The 30% limit applies to consumptive financing." error={err("financing_type")} {...register("financing_type")} options={[["consumptive", "Consumptive"], ["productive", "Productive"], ["not_determined", "Not determined"]]} />
      </div></fieldset>

      <div className="actions">
        <button type="submit" className="button primary" disabled={loading}>Analyze credit risk</button>
        <button type="button" className="button" disabled={loading} onClick={() => { reset(emptyCredit); onReset(); }}>Reset form</button>
      </div>
    </form>
  );
}
