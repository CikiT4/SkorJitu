"""Print the structure of lc_model_C.joblib so you can write model_contract.json.

Run from backend/:  python -m ml.credit.inspect_model
Only load model files you created or trust: joblib files can run code.
"""
import sys
from pathlib import Path

import joblib

HERE = Path(__file__).resolve().parent


def describe(obj, name="artifact", depth=0):
    pad = "  " * depth
    if isinstance(obj, dict):
        print(f"{pad}{name}: dict")
        for key, value in obj.items():
            describe(value, str(key), depth + 1)
        return
    text = repr(obj)
    print(f"{pad}{name}: {type(obj).__name__} = {text[:300]}")
    for attr in ("classes_", "feature_names_in_"):
        if hasattr(obj, attr):
            print(f"{pad}  .{attr}: {list(getattr(obj, attr))}")


if __name__ == "__main__":
    sys.path.insert(0, str(HERE))
    describe(joblib.load(HERE / "lc_model_C.joblib"))
