import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, forwardRef } from "react";
import { groupDigits, digitsOnly } from "../utils/format";

export function Tooltip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="tip">
      <button type="button" className="tip-button" aria-label={`About ${label}`} aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen(!open)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>?</button>
      {open && <span role="tooltip" id={id} className="tip-text">{text}</span>}
    </span>
  );
}

interface Shell { label: string; tip?: string; error?: string }

function Field({ id, label, tip, error, children }: Shell & { id: string; children: ReactNode }) {
  return (
    <div className="field">
      <div className="field-label">
        <label htmlFor={id}>{label}</label>
        {tip && <Tooltip label={label} text={tip} />}
      </div>
      {children}
      {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

const aria = (id: string, error?: string) => ({ id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : undefined });

export const TextField = forwardRef<HTMLInputElement, Shell & InputHTMLAttributes<HTMLInputElement> & { suffix?: string }>(
  function TextField({ label, tip, error, suffix, ...props }, ref) {
    const id = useId();
    return (
      <Field id={id} label={label} tip={tip} error={error}>
        <div className="control">
          <input ref={ref} {...props} {...aria(id, error)} autoComplete="off" />
          {suffix && <span className="affix">{suffix}</span>}
        </div>
      </Field>
    );
  });

export const SelectField = forwardRef<HTMLSelectElement, Shell & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly (readonly [string, string])[] }>(
  function SelectField({ label, tip, error, options, ...props }, ref) {
    const id = useId();
    return (
      <Field id={id} label={label} tip={tip} error={error}>
        <div className="control">
          <select ref={ref} {...props} {...aria(id, error)}>
            <option value="">Choose one</option>
            {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
          </select>
        </div>
      </Field>
    );
  });

export function CurrencyInput({ label, tip, error, value, onChange, onBlur }:
  Shell & { value: string; onChange: (v: string) => void; onBlur?: () => void }) {
  const id = useId();
  return (
    <Field id={id} label={label} tip={tip} error={error}>
      <div className="control">
        <span className="affix">Rp</span>
        <input {...aria(id, error)} inputMode="numeric" autoComplete="off" value={groupDigits(value)}
          onChange={(e) => onChange(digitsOnly(e.target.value))} onBlur={onBlur} />
      </div>
    </Field>
  );
}
