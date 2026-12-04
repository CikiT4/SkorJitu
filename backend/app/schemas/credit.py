from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

HomeOwnership = Literal["own", "mortgage", "rent"]
LoanPurpose = Literal[
    "small_business", "car", "medical", "moving", "vacation", "wedding",
    "home_improvement", "major_purchase", "debt_consolidation", "credit_card", "other",
]
MAX_IDR = 1_000_000_000_000_000


class CreditInput(BaseModel):
    """Shared by Self Check and Company Risk."""

    model_config = ConfigDict(extra="forbid")

    age: int = Field(ge=0, le=130)
    marital_status: Literal["married", "unmarried"]
    monthly_income: float = Field(gt=0, le=MAX_IDR, allow_inf_nan=False)
    loan_amount: float = Field(gt=0, le=MAX_IDR, allow_inf_nan=False)
    existing_installments: float = Field(ge=0, le=MAX_IDR, allow_inf_nan=False)
    new_installment: float = Field(gt=0, le=MAX_IDR, allow_inf_nan=False)
    employment_length: int = Field(ge=0, le=80)
    home_ownership: HomeOwnership
    loan_purpose: LoanPurpose
    delinquencies_2y: int = Field(ge=0, le=1000)
    card_utilization: float = Field(ge=0, le=100, allow_inf_nan=False)
    nationality: Literal["indonesian", "non_indonesian"]
    financing_type: Literal["consumptive", "productive", "not_determined"]
