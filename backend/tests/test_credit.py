import pytest
from pydantic import ValidationError

from app.schemas.credit import CreditInput
from app.services.credit_service import analyze_credit
from app.services.features import build_features, dti, installment_to_income, loan_to_income
from app.services.summary import summarize
from ml.credit.ml_predict import CreditModel, aggregate_contributions, classify, out_of_range
from ml.credit.ojk_check import check_age, check_income, check_ratio, repayment_ratio

BASE = dict(age=30, marital_status="unmarried", monthly_income=10_000_000, loan_amount=24_000_000,
            existing_installments=1_000_000, new_installment=2_000_000, employment_length=14,
            home_ownership="rent", loan_purpose="car", delinquencies_2y=0, card_utilization=40,
            nationality="indonesian", financing_type="consumptive")


@pytest.mark.parametrize("field,value", [
    ("age", -1), ("monthly_income", 0), ("loan_amount", 0), ("existing_installments", -1),
    ("new_installment", 0), ("delinquencies_2y", -1), ("card_utilization", 101),
    ("loan_purpose", "boat"), ("monthly_income", float("inf")),
])
def test_invalid_input(field, value):
    with pytest.raises(ValidationError):
        CreditInput(**{**BASE, field: value})


def test_ratios():
    assert loan_to_income(24_000_000, 10_000_000) == pytest.approx(0.2)
    assert installment_to_income(2_000_000, 10_000_000) == pytest.approx(0.2)
    assert dti(1_000_000, 10_000_000) == pytest.approx(10)
    assert repayment_ratio(1_000_000, 2_000_000, 10_000_000) == pytest.approx(30)


def test_mapping_and_clipping():
    f = build_features(BASE)
    assert (f["home_ownership"], f["purpose"], f["emp_length"]) == ("RENT", "car", 10)
    for ui, code in [("own", "OWN"), ("mortgage", "MORTGAGE")]:
        assert build_features({**BASE, "home_ownership": ui})["home_ownership"] == code


def test_ojk_age_and_income():
    assert check_age(18, False, True)["status"] == "Pass"
    assert check_age(17, False, True)["status"] == "Fail"
    assert check_age(17, True, True)["status"] == "Pass"
    assert check_age(30, False, False)["status"] == "Outside Scope"
    assert check_income(3_000_000, True)["status"] == "Pass"
    assert check_income(2_999_999, True)["status"] == "Fail"
    assert check_income(9_000_000, False)["status"] == "Outside Scope"


@pytest.mark.parametrize("existing,kind,status", [
    (1_000_000, "consumptive", "Pass"), (1_000_001, "consumptive", "Fail"),
    (9_000_000, "productive", "Not Applied"), (9_000_000, "not_determined", "Not Applied"),
])
def test_ojk_ratio(existing, kind, status):
    assert check_ratio(existing, 2_000_000, 10_000_000, kind)["status"] == status


def test_summary_matrix():
    assert summarize("self", "Low", "Pass")["label"] == "Positive Alignment"
    assert summarize("self", "High", "Fail")["label"] == "Regulatory and Risk Concerns"
    assert summarize("company", "Medium", "Fail")["label"] == "Both checks indicate caution"
    assert summarize("self", "Low", "Not fully applicable")["status"] == "not_applicable"
    assert summarize("self", None, "Pass")["status"] == "incomplete"


def test_classify_boundaries():
    t = dict(low_upper=0.2, high_lower=0.6, at_low_upper="Medium", at_high_lower="High")
    assert [classify(s, t) for s in (0.1, 0.2, 0.59, 0.6)] == ["Low", "Medium", "Medium", "High"]


def test_out_of_range():
    items = out_of_range({"dti": 80, "emp_length": 5}, {"dti": [0, 40], "emp_length": {"min": 0, "max": 10}})
    assert [i["feature"] for i in items] == ["dti"]


def test_shap_aggregation():
    got = aggregate_contributions(["cat__purpose_car", "cat__purpose_other", "num__dti"], [1, 2, -1], ["purpose", "dti"])
    assert got == {"purpose": 3.0, "dti": -1.0}
    with pytest.raises(ValueError):
        aggregate_contributions(["pca0"], [1], ["dti"])


def test_missing_model_keeps_ojk(tmp_path):
    out = analyze_credit(BASE, "company", model=CreditModel(tmp_path))
    assert out["risk"] == {"status": "unavailable", "class": None, "code": "model_missing",
                           "message": "lc_model_C.joblib has not been added."}
    assert out["summary"]["status"] == "incomplete"
    assert out["ojk"]["overall"] == "Pass"
    assert out["summary"]["ratios"]["dti_pct"] == pytest.approx(10)


def test_missing_preprocessing_and_contract(tmp_path):
    (tmp_path / "lc_model_C.joblib").write_bytes(b"x")
    assert CreditModel(tmp_path).status()["code"] == "preprocessing_missing"
    (tmp_path / "preprocessing.py").write_text("")
    assert CreditModel(tmp_path).status()["code"] == "contract_missing"
