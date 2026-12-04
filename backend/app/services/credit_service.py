"""The one analysis path for Self Check and Company Risk."""
from app.services.features import build_features
from app.services.summary import summarize
from ml.credit.ml_predict import ModelUnavailable, credit_model
from ml.credit.ojk_check import repayment_ratio, run_checks

TOP_FACTORS = {"self": 3, "company": 6}


def analyze_credit(data: dict, mode: str, model=credit_model) -> dict:
    features = build_features(data)
    ojk = run_checks(data)
    try:
        result = model.analyze(features, TOP_FACTORS[mode])
        risk = {"status": "available", **result}
        risk_class = result["class"]
    except ModelUnavailable as e:
        risk = {"status": "unavailable", "class": None, "code": e.code, "message": e.message}
        risk_class = None
    summary = summarize(mode, risk_class, ojk["overall"])
    if mode == "company":
        summary["ratios"] = {
            "dti_pct": features["dti"],
            "loan_to_income": features["loan_to_income"],
            "installment_to_income": features["installment_to_income"],
            "repayment_ratio_pct": repayment_ratio(
                data["existing_installments"], data["new_installment"], data["monthly_income"]),
        }
    return {"ojk": ojk, "risk": risk, "summary": summary,
            "metadata": {"mode": mode, "complete": risk_class is not None,
                         "income_verified": False, "stored": False}}
