"""Combine ML class and OJK outcome. Never an approval or rejection."""

SELF = {
    ("Low", "Pass"): ("Positive Alignment", "The model signals low risk and the three rule checks pass. This is not a lending decision."),
    ("Low", "Fail"): ("OJK Rule Restriction", "The model signals low risk, but at least one OJK check is not met."),
    ("Medium", "Pass"): ("Caution Required", "The rule checks pass, but the model signals elevated risk."),
    ("High", "Pass"): ("Caution Required", "The rule checks pass, but the model signals elevated risk."),
    ("Medium", "Fail"): ("OJK Restriction + Risk Signal", "At least one OJK check is not met and the model signals medium risk."),
    ("High", "Fail"): ("Regulatory and Risk Concerns", "At least one OJK check is not met and the model signals high risk."),
}
COMPANY = {
    ("Low", "Pass"): "No additional signals from these checks",
    ("Low", "Fail"): "OJK rule not met. Review required",
    ("Medium", "Pass"): "Additional verification recommended",
    ("High", "Pass"): "Additional verification recommended",
    ("Medium", "Fail"): "Both checks indicate caution",
    ("High", "Fail"): "Both checks indicate caution",
}


def summarize(mode: str, risk_class: str | None, ojk_overall: str) -> dict:
    if risk_class is None:
        return {"status": "incomplete", "label": "Analysis incomplete",
                "message": "The machine learning result is unavailable, so no combined summary is given."
                           + (" At least one OJK check is not met." if ojk_overall == "Fail" else "")}
    if (risk_class, ojk_overall) not in SELF:
        return {"status": "not_applicable", "label": "Combined summary not applied",
                "message": "Some OJK checks do not apply to this case. Read the model result and each check separately."}
    if mode == "company":
        return {"status": "ok", "label": COMPANY[(risk_class, ojk_overall)],
                "message": "A review signal for the analyst. It is not a credit decision."}
    label, message = SELF[(risk_class, ojk_overall)]
    return {"status": "ok", "label": label, "message": message}
