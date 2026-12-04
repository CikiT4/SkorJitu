"""Fraud model adapter. Independent of the credit module."""
import importlib.util
from importlib import metadata
from pathlib import Path

FRAUD_DIR = Path(__file__).resolve().parent


class FraudUnavailable(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code, self.message = code, message


class FraudModel:
    def __init__(self, directory: Path = FRAUD_DIR):
        self.directory = Path(directory)
        self._loaded = None

    def load(self):
        if self._loaded:
            return self._loaded
        model_path = self.directory / "fraud_model.joblib"
        prep_path = self.directory / "fraud_preprocessing.py"
        if not model_path.is_file():
            raise FraudUnavailable("model_missing", "fraud_model.joblib has not been added.")
        if not prep_path.is_file():
            raise FraudUnavailable("preprocessing_missing", "fraud_preprocessing.py is missing.")
        try:
            spec = importlib.util.spec_from_file_location("skorjitu_fraud_preprocessing", prep_path)
            prep = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(prep)
            if not prep.CONFIGURED:
                raise FraudUnavailable("mapping_missing", "The fraud feature mapping has not been defined.")
            for package, wanted in prep.REQUIRED_VERSIONS.items():
                if metadata.version(package) != wanted:
                    raise FraudUnavailable("version_mismatch", f"{package} does not match training version {wanted}.")
            import joblib
            model = joblib.load(model_path)
            if not hasattr(model, "predict"):
                raise FraudUnavailable("invalid_schema", "The fraud artifact cannot make predictions.")
        except FraudUnavailable:
            raise
        except Exception as exc:
            raise FraudUnavailable("load_failed", f"The fraud model could not be loaded ({type(exc).__name__}).")
        self._loaded = (model, prep)
        return self._loaded

    def status(self) -> dict:
        try:
            self.load()
            return {"available": True, "code": "ready", "message": "Fraud model loaded."}
        except FraudUnavailable as e:
            return {"available": False, "code": e.code, "message": e.message}

    def predict(self, transaction: dict) -> dict:
        model, prep = self.load()
        try:
            frame = prep.build_features(transaction)
            raw = str(model.predict(frame)[0])
        except Exception as exc:
            raise FraudUnavailable("prediction_failed", f"Prediction failed ({type(exc).__name__}).")
        return {"label": prep.CLASS_LABELS.get(raw, raw), "raw_class": raw,
                "explanation": self.explain(model, frame)}

    def explain(self, model, frame) -> dict:
        try:
            import shap
            estimator, matrix, names = model, frame, list(frame.columns)
            if hasattr(model, "steps"):
                estimator = model.steps[-1][1]
                if len(model.steps) > 1:
                    matrix = model[:-1].transform(frame)
                    names = list(model[:-1].get_feature_names_out())
            if hasattr(matrix, "toarray"):
                matrix = matrix.toarray()
            values = shap.TreeExplainer(estimator).shap_values(matrix)
            if isinstance(values, list):
                values = values[-1]
                target = str(estimator.classes_[-1])
            elif values.ndim == 3:
                values = values[:, :, -1]
                target = str(estimator.classes_[-1])
            else:
                target = str(estimator.classes_[1])
            pairs = sorted(zip(names, values[0]), key=lambda p: abs(p[1]), reverse=True)[:6]
            return {"status": "available", "toward_class": prep_label(self, target),
                    "factors": [{"feature": n.split("__")[-1], "contribution": round(float(v), 4)} for n, v in pairs],
                    "note": "SHAP describes statistical contribution to model prediction. It does not prove causation."}
        except Exception:
            return {"status": "unavailable", "factors": [],
                    "message": "No SHAP explanation is available for this model."}


def prep_label(adapter: "FraudModel", raw: str) -> str:
    return adapter._loaded[1].CLASS_LABELS.get(raw, raw)


fraud_model = FraudModel()
