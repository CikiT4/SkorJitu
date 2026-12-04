import type { ReactNode } from "react";
import type { ApiError } from "../services/api";

export const DisclaimerBanner = ({ children }: { children: ReactNode }) => <aside className="banner">{children}</aside>;

export const LoadingState = ({ text }: { text: string }) => (
  <div className="loading" role="status"><span className="spinner" aria-hidden="true" />{text}</div>
);

export const ErrorMessage = ({ error }: { error: ApiError }) => (
  <div className="error-box" role="alert">
    <p><strong>{error.message}</strong></p>
    {error.fields.length > 0 && <ul>{error.fields.map((f, i) => <li key={i}>{f.field.replace(/_/g, " ")}: {f.message}</li>)}</ul>}
  </div>
);
