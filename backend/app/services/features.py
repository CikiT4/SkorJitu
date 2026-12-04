"""Credit feature engineering, shared by both credit modules."""

PURPOSES = (
    "small_business", "car", "medical", "moving", "vacation", "wedding",
    "home_improvement", "major_purchase", "debt_consolidation", "credit_card", "other",
)
HOME_OWNERSHIP = {"own": "OWN", "mortgage": "MORTGAGE", "rent": "RENT"}
MAX_EMP_LENGTH = 10


def loan_to_income(loan_amount: float, monthly_income: float) -> float:
    return loan_amount / (monthly_income * 12)


def installment_to_income(new_installment: float, monthly_income: float) -> float:
    return new_installment / monthly_income


def dti(existing_installments: float, monthly_income: float) -> float:
    """Existing debt only. This is not the OJK repayment ratio."""
    return existing_installments / monthly_income * 100


def build_features(data: dict) -> dict:
    income = data["monthly_income"]
    if data["loan_purpose"] not in PURPOSES:
        raise ValueError("Unknown loan purpose")
    return {
        "loan_to_income": loan_to_income(data["loan_amount"], income),
        "installment_to_income": installment_to_income(data["new_installment"], income),
        "dti": dti(data["existing_installments"], income),
        "revol_util": data["card_utilization"],
        "emp_length": min(data["employment_length"], MAX_EMP_LENGTH),
        "delinq_2yrs": data["delinquencies_2y"],
        "home_ownership": HOME_OWNERSHIP[data["home_ownership"]],
        "purpose": data["loan_purpose"],
    }
