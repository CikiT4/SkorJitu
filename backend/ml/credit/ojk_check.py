"""Rule checks from SEOJK 19/SEOJK.06/2025. No machine learning here."""

REGULATION = "SEOJK 19/SEOJK.06/2025"
MIN_AGE = 18
MIN_INCOME_IDR = 3_000_000
MAX_RATIO_PCT = 30.0

PASS, FAIL = "Pass", "Fail"
NOT_APPLIED, OUTSIDE = "Not Applied", "Outside Scope"


def format_idr(value: float) -> str:
    return "Rp " + f"{value:,.0f}".replace(",", ".")


def _rule(key, name, actual, threshold, status, reference, reason=None, note=None) -> dict:
    return {
        "key": key, "rule": name, "actual": actual, "threshold": threshold,
        "status": status, "reference": f"{REGULATION}, {reference}",
        "reason": reason, "note": note,
    }


def check_age(age: int, married: bool, indonesian: bool) -> dict:
    actual = f"{age} years, {'married' if married else 'unmarried'}"
    threshold = f"At least {MIN_AGE} years old, or married"
    ref = "Roman IX Number 6 Letter a"
    if not indonesian:
        return _rule("age", "Borrower age", actual, threshold, OUTSIDE, ref,
                     "This check is applied to Indonesian citizens only.")
    ok = age >= MIN_AGE or married
    return _rule("age", "Borrower age", actual, threshold, PASS if ok else FAIL, ref,
                 None if ok else "Under 18 and unmarried.")


def check_income(income: float, indonesian: bool) -> dict:
    actual = format_idr(income)
    threshold = f"At least {format_idr(MIN_INCOME_IDR)} gross per month"
    ref = "Roman IX Number 6 Letter b"
    note = "Income is as entered and has not been verified. It is not supporting evidence."
    if not indonesian:
        return _rule("income", "Monthly gross income", actual, threshold, OUTSIDE, ref,
                     "This check is applied to Indonesian citizens only.", note)
    ok = income >= MIN_INCOME_IDR
    return _rule("income", "Monthly gross income", actual, threshold, PASS if ok else FAIL, ref,
                 None if ok else "Entered income is below the minimum.", note)


def repayment_ratio(existing: float, new: float, income: float) -> float:
    return (existing + new) / income * 100


def check_ratio(existing: float, new: float, income: float, financing_type: str) -> dict:
    ratio = repayment_ratio(existing, new, income)
    actual = f"{ratio:.2f}%"
    threshold = f"At most {MAX_RATIO_PCT:.0f}% (consumptive financing, from 2026)"
    ref = "Roman XIII Number 2"
    note = ("Interpretation: monthly calculation of all principal and economic benefit "
            "payments to all creditors, divided by monthly gross income.")
    if financing_type == "productive":
        status, reason = NOT_APPLIED, "The 30% limit is not applied to productive financing."
    elif financing_type != "consumptive":
        status, reason = NOT_APPLIED, "Financing type is not determined."
    else:
        # tolerance keeps an exact 30% from failing through float rounding
        ok = ratio <= MAX_RATIO_PCT + 1e-9
        status = PASS if ok else FAIL
        reason = None if ok else "Total monthly installments exceed 30% of gross income."
    result = _rule("ratio", "Installment ratio", actual, threshold, status, ref, reason, note)
    result["ratio_pct"] = ratio
    result["limit_pct"] = MAX_RATIO_PCT
    return result


def run_checks(data: dict) -> dict:
    indonesian = data["nationality"] == "indonesian"
    rules = [
        check_age(data["age"], data["marital_status"] == "married", indonesian),
        check_income(data["monthly_income"], indonesian),
        check_ratio(data["existing_installments"], data["new_installment"],
                    data["monthly_income"], data["financing_type"]),
    ]
    statuses = [r["status"] for r in rules]
    if FAIL in statuses:
        overall = FAIL
    elif all(s == PASS for s in statuses):
        overall = PASS
    else:
        overall = "Not fully applicable"
    return {"rules": rules, "overall": overall,
            "disclaimer": "Only these three checks are run. This is not full OJK regulatory compliance."}
