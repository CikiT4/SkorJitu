import shutil

import joblib
import pytest
from pydantic import ValidationError
from sklearn.tree import DecisionTreeClassifier

from app.schemas.fraud import TransactionInput
from app.services.fraud_service import analyze_transaction, input_observations
from ml.fraud.fraud_predict import FRAUD_DIR, FraudModel, FraudUnavailable

TX = dict(card_type="credit", card_entry_mode="chip", card_present=True, issuer_country="ID",
          transaction_country="ID", ip_country="ID", channel="pos", amount=250000, currency="IDR",
          transaction_time="2026-01-15T10:30", transactions_24h=2, average_amount=200000,
          minutes_since_previous=240, failed_attempts_24h=0)


@pytest.mark.parametrize("extra", [{"cvv": "123"}, {"card_token": "4111111111111111"}, {"card_token": "tok_4111111111111111"}])
def test_rejects_sensitive_data(extra):
    with pytest.raises(ValidationError):
        TransactionInput(**TX, **extra)


def test_observations_are_facts():
    assert len(input_observations(TX)) == 1
    assert len(input_observations({**TX, "ip_country": "SG", "card_present": False})) == 3


def test_missing_model_never_predicts(tmp_path):
    with pytest.raises(FraudUnavailable) as e:
        analyze_transaction(TX, model=FraudModel(tmp_path))
    assert e.value.code == "model_missing"


def test_unconfigured_mapping(tmp_path):
    (tmp_path / "fraud_model.joblib").write_bytes(b"x")
    shutil.copy(FRAUD_DIR / "fraud_preprocessing.py", tmp_path)
    assert FraudModel(tmp_path).status()["code"] == "mapping_missing"


def test_configured_preprocessing_and_loading(tmp_path):
    """Throwaway test model in a temp folder; never used by the app."""
    joblib.dump(DecisionTreeClassifier().fit([[1], [1000000]], ["a", "b"]), tmp_path / "fraud_model.joblib")
    (tmp_path / "fraud_preprocessing.py").write_text(
        "CONFIGURED=True\nREQUIRED_VERSIONS={}\nCLASS_LABELS={}\n"
        "def build_features(t):\n    return [[t['amount']]]\n")
    out = analyze_transaction(TX, model=FraudModel(tmp_path))
    assert out["prediction"]["label"] in {"a", "b"}
    assert out["prediction"]["risk_class"] is None
