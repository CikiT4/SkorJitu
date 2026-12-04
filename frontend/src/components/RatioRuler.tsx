/** The 30% repayment limit drawn on a 0–60% rule. The scale widens for larger ratios. */
export default function RatioRuler({ ratio, limit = 30, applied = true }: { ratio?: number; limit?: number; applied?: boolean }) {
  const max = Math.max(60, ratio === undefined ? 0 : Math.ceil(ratio / 10) * 10);
  const at = (v: number) => `${(v / max) * 100}%`;
  const over = applied && ratio !== undefined && ratio > limit;
  const label = ratio === undefined
    ? `Scale from 0 to ${max} percent with the limit marked at ${limit} percent`
    : `Installment ratio ${ratio.toFixed(2)} percent${applied ? `, limit ${limit} percent` : ", limit not applied"}`;
  return (
    <div className="ruler" role="img" aria-label={label}>
      <div className="ruler-track">
        {ratio === undefined && <span className="ruler-zone" style={{ width: at(limit) }} />}
        {ratio !== undefined && <span className={`ruler-fill ${over ? "over" : applied ? "under" : "neutral"}`} style={{ width: at(Math.min(ratio, max)) }} />}
        {applied && <span className="ruler-limit" style={{ left: at(limit) }}><b>{limit}% limit</b></span>}
      </div>
      <div className="ruler-scale"><span>0%</span><span>{max / 2 === limit ? "" : `${max / 2}%`}</span><span>{max}%</span></div>
    </div>
  );
}
