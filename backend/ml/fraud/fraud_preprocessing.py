"""Fraud feature mapping. Deliberately not configured.

No fraud dataset or model has been inspected, so no mapping exists. After you
inspect them:
  1. Implement build_features() to return a one-row pandas DataFrame with
     exactly the model's columns, in training order.
  2. If your dataset documents what each class value means, fill CLASS_LABELS,
     e.g. {"<model class as string>": "<label>"}. Otherwise raw values are shown.
  3. Set CONFIGURED = True and list the training versions in REQUIRED_VERSIONS.
"""
CONFIGURED = False
REQUIRED_VERSIONS: dict[str, str] = {}
CLASS_LABELS: dict[str, str] = {}


def build_features(transaction: dict):
    raise NotImplementedError("Fraud feature mapping is not defined yet.")
