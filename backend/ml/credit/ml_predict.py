"""Credit model adapter.

The adapter never guesses how lc_model_C.joblib is laid out. You inspect the
artifact (inspect_model.py) and describe it in model_contract.json. Until then,
or if anything does not match, the model is reported unavailable.
The calibrator is never read, and scores never leave this module.
"""
import importlib.util
import json
import sys
from importlib import metadata
from pathlib import Path

CREDIT_DIR = Path(__file__).resolve().parent
COMPUTABLE = ("loan_to_income", "installment_to_income", "dti", "revol_util",
              "emp_length", "delinq_2yrs", "home_ownership", "purpose")
SHAP_NOTE = "SHAP describes statistical contribution to model prediction. It does not prove causation."


class ModelUnavailable(Exception):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code, self.message = code, message


def lookup(obj, dotted: str):
    for part in dotted.split("."):
        if not isinstance(obj, dict) or part not in obj:
            raise ModelUnavailable("invalid_schema", f"Model artifact has no entry '{dotted}'.")
        obj = obj[part]
    return obj


def check_versions(required: dict) -> None:
    for package, wanted in required.items():
        try:
            found = metadata.version(package)
        except metadata.PackageNotFoundError:
            raise ModelUnavailable("version_mismatch", f"{package} is not installed (training used {wanted}).")
        if found != wanted:
            raise ModelUnavailable("version_mismatch", f"{package} {found} is installed, training used {wanted}.")


def classify(score: float, t: dict) -> str:
    low, high = t["low_upper"], t["high_lower"]
    if score < low or (score == low and t["at_low_upper"] == "Low"):
        return "Low"
    if score > high or (score == high and t["at_high_lower"] == "High"):
        return "High"
    return "Medium"


def out_of_range(features: dict, ranges: dict) -> list[dict]:
    flagged = []
    for name, bounds in ranges.items():
        value = features.get(name)
        if not isinstance(value, (int, float)):
            continue
        lo, hi = (bounds["min"], bounds["max"]) if isinstance(bounds, dict) else (bounds[0], bounds[1])
        if value < lo or value > hi:
            flagged.append({"feature": name, "value": value, "min": float(lo), "max": float(hi)})
    return flagged


def aggregate_contributions(names: list[str], values: list[float], originals: list[str]) -> dict:
    """Sum transformed (for example one-hot) columns back to the original features."""
    totals: dict[str, float] = {}
    for name, value in zip(names, values, strict=True):
        short = name.split("__")[-1]
        matches = [o for o in originals if short == o or short.startswith(o + "_")]
        if not matches:
            raise ValueError("A transformed feature could not be traced to an input feature")
        key = max(matches, key=len)
        totals[key] = totals.get(key, 0.0) + float(value)
    return totals


class CreditModel:
    def __init__(self, directory: Path = CREDIT_DIR):
        self.directory = Path(directory)
        self._loaded = None

    def load(self) -> dict:
        if self._loaded:
            return self._loaded
        model_path = self.directory / "lc_model_C.joblib"
        prep_path = self.directory / "preprocessing.py"
        contract_path = self.directory / "model_contract.json"
        if not model_path.is_file():
            raise ModelUnavailable("model_missing", "lc_model_C.joblib has not been added.")
        if not prep_path.is_file():
            raise ModelUnavailable("preprocessing_missing", "preprocessing.py has not been added.")
        if not contract_path.is_file():
            raise ModelUnavailable("contract_missing", "model_contract.json has not been written yet.")
        try:
            contract = json.loads(contract_path.read_text(encoding="utf-8"))
            check_versions(contract["versions"])
            # the artifact may reference functions in a module named "preprocessing"
            spec = importlib.util.spec_from_file_location("preprocessing", prep_path)
            module = importlib.util.module_from_spec(spec)
            sys.modules["preprocessing"] = module
            spec.loader.exec_module(module)
            import joblib
            artifact = joblib.load(model_path)
            pipeline = lookup(artifact, contract["pipeline_key"])
            features = list(lookup(artifact, contract["features_key"]))
            columns = contract.get("column_names", {})  # our name -> artifact name
            ours = {columns.get(n, n): n for n in COMPUTABLE}
            unknown = [f for f in features if f not in ours]
            if unknown:
                raise ModelUnavailable("invalid_schema", f"Model expects features this app cannot compute: {unknown}")
            t = contract["thresholds"]
            thresholds = {
                "low_upper": float(lookup(artifact, t["low_upper_key"])),
                "high_lower": float(lookup(artifact, t["high_lower_key"])),
                "at_low_upper": t["at_low_upper"], "at_high_lower": t["at_high_lower"],
            }
            if thresholds["low_upper"] > thresholds["high_lower"]:
                raise ModelUnavailable("invalid_schema", "Category thresholds are in the wrong order.")
            if t["at_low_upper"] not in ("Low", "Medium") or t["at_high_lower"] not in ("Medium", "High"):
                raise ModelUnavailable("invalid_schema", "Threshold boundary settings are invalid.")
            classes = list(pipeline.classes_)
            positive = classes.index(contract["positive_class"])
            ranges = lookup(artifact, contract["ranges_key"]) if contract.get("ranges_key") else None
            preprocess = contract.get("preprocess_function")
            preprocess = getattr(module, preprocess) if preprocess else None
        except ModelUnavailable:
            raise
        except Exception as exc:  # detail stays out of the response
            raise ModelUnavailable("load_failed", f"The model could not be loaded ({type(exc).__name__}).")
        self._loaded = dict(pipeline=pipeline, features=features, ours=ours, thresholds=thresholds,
                            positive=positive, ranges=ranges, preprocess=preprocess)
        return self._loaded

    def status(self) -> dict:
        try:
            self.load()
            return {"available": True, "code": "ready", "message": "Credit model loaded."}
        except ModelUnavailable as e:
            return {"available": False, "code": e.code, "message": e.message}

    def analyze(self, features: dict, top_n: int) -> dict:
        m = self.load()
        try:
            import pandas as pd
            frame = pd.DataFrame([[features[m["ours"][c]] for c in m["features"]]], columns=m["features"])
            if m["preprocess"]:
                frame = m["preprocess"](frame)
            score = float(m["pipeline"].predict_proba(frame)[0][m["positive"]])
            risk_class = classify(score, m["thresholds"])
        except Exception as exc:
            raise ModelUnavailable("prediction_failed", f"Prediction failed ({type(exc).__name__}).")
        if m["ranges"] is None:
            ranges = {"status": "unavailable", "items": []}
        else:
            try:
                named = {c: features[m["ours"][c]] for c in m["features"]}
                ranges = {"status": "checked", "items": [
                    {**i, "feature": m["ours"].get(i["feature"], i["feature"])}
                    for i in out_of_range(named, m["ranges"])]}
            except Exception:
                ranges = {"status": "unavailable", "items": []}
        return {"class": risk_class, "out_of_range": ranges,
                "explanation": self.explain(m, frame, features, top_n)}

    def explain(self, m: dict, frame, features: dict, top_n: int) -> dict:
        try:
            import shap
            pipeline = m["pipeline"]
            if hasattr(pipeline, "steps"):
                estimator = pipeline.steps[-1][1]
                transform = pipeline[:-1] if len(pipeline.steps) > 1 else None
            else:
                estimator, transform = pipeline, None
            matrix = transform.transform(frame) if transform is not None else frame
            names = list(transform.get_feature_names_out()) if transform is not None else list(frame.columns)
            if hasattr(matrix, "toarray"):
                matrix = matrix.toarray()
            values = shap.TreeExplainer(estimator).shap_values(matrix)
            if isinstance(values, list):
                values = values[m["positive"]]
                flip = 1
            else:
                flip = -1 if m["positive"] == 0 and values.ndim == 2 else 1
                if values.ndim == 3:
                    values = values[:, :, m["positive"]]
            totals = aggregate_contributions(names, [v * flip for v in values[0]], m["features"])
            top = sorted(totals.items(), key=lambda kv: abs(kv[1]), reverse=True)[:top_n]
            factors = [{
                "feature": m["ours"][name], "value": features[m["ours"][name]],
                "contribution": round(c, 4),
                "direction": "raises" if c > 0 else "lowers" if c < 0 else "neutral",
            } for name, c in top]
            return {"status": "available", "factors": factors, "note": SHAP_NOTE}
        except Exception:
            return {"status": "unavailable", "factors": [], "note": SHAP_NOTE,
                    "message": "The explanation could not be calculated for this result."}


credit_model = CreditModel()
