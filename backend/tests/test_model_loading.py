"""Adapter tests using a throwaway model built inside a temp folder.
They test the loading code only. This model is never used by the app."""
import json
from importlib import metadata

import joblib
import pandas as pd
import pytest
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from app.services.features import build_features
from ml.credit.ml_predict import CreditModel
from tests.test_credit import BASE

FEATURES = ["loan_to_income", "installment_to_income", "dti", "revol_util", "emp_length",
            "delinq_2yrs", "home_ownership", "purpose"]


def make_dir(path, versions):
    rows = [build_features({**BASE, "loan_amount": BASE["loan_amount"] * i}) for i in (1, 2, 3, 4)]
    pipe = Pipeline([
        ("prep", ColumnTransformer([("cat", OneHotEncoder(), ["home_ownership", "purpose"])], remainder="passthrough")),
        ("model", RandomForestClassifier(n_estimators=3, random_state=0)),
    ]).fit(pd.DataFrame(rows)[FEATURES], [0, 0, 1, 1])
    joblib.dump({"p": pipe, "f": FEATURES, "lo": 0.3, "hi": 0.7, "r": {"dti": [0, 5]}}, path / "lc_model_C.joblib")
    (path / "preprocessing.py").write_text("")
    (path / "model_contract.json").write_text(json.dumps({
        "versions": versions, "pipeline_key": "p", "features_key": "f", "positive_class": 1,
        "thresholds": {"low_upper_key": "lo", "high_lower_key": "hi", "at_low_upper": "Medium", "at_high_lower": "High"},
        "ranges_key": "r"}))
    return CreditModel(path)


def test_loads_and_predicts_without_probability(tmp_path):
    model = make_dir(tmp_path, {"scikit-learn": metadata.version("scikit-learn")})
    result = model.analyze(build_features(BASE), 3)
    assert result["class"] in {"Low", "Medium", "High"}
    assert result["out_of_range"]["items"][0]["feature"] == "dti"
    assert result["explanation"]["status"] in {"available", "unavailable"}
    assert "score" not in result and "probability" not in str(result)


def test_shap_failure_is_reported(tmp_path, monkeypatch):
    model = make_dir(tmp_path, {})
    monkeypatch.setitem(__import__("sys").modules, "shap", None)
    explanation = model.analyze(build_features(BASE), 3)["explanation"]
    assert explanation["status"] == "unavailable" and explanation["factors"] == []


def test_shap_output(tmp_path):
    pytest.importorskip("shap")
    explanation = make_dir(tmp_path, {}).analyze(build_features(BASE), 6)["explanation"]
    assert explanation["status"] == "available" and 0 < len(explanation["factors"]) <= 6


def test_version_mismatch(tmp_path):
    assert make_dir(tmp_path, {"scikit-learn": "0.0.1"}).status()["code"] == "version_mismatch"
