import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

Country = Field(pattern=r"^[A-Z]{2}$")


class TransactionInput(BaseModel):
    """Form-level fields. Only those your fraud preprocessing selects reach the model."""

    model_config = ConfigDict(extra="forbid")  # rejects cvv, pin, otp and similar

    card_type: Literal["credit", "debit", "prepaid"]
    card_entry_mode: Literal["chip", "contactless", "swipe", "manual", "online_token"]
    card_present: bool
    issuer_country: str = Country
    card_token: str | None = None

    transaction_country: str = Country
    ip_country: str = Country
    channel: Literal["pos", "online", "mobile", "atm"]
    distance_km: float | None = Field(default=None, ge=0, le=40100, allow_inf_nan=False)

    amount: float = Field(gt=0, le=1e15, allow_inf_nan=False)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    merchant_category: str | None = Field(default=None, max_length=60, pattern=r"^[A-Za-z _&-]*$")
    transaction_time: datetime
    transactions_24h: int = Field(ge=0, le=100000)
    average_amount: float = Field(ge=0, le=1e15, allow_inf_nan=False)
    minutes_since_previous: float = Field(ge=0, le=5_300_000, allow_inf_nan=False)
    failed_attempts_24h: int = Field(ge=0, le=100000)

    @field_validator("card_token")
    @classmethod
    def token_only(cls, value):
        if not value:
            return None
        if not re.fullmatch(r"tok_[A-Za-z0-9_]{4,40}", value) or sum(c.isdigit() for c in value) >= 12:
            raise ValueError("Use a tokenized reference such as tok_demo_4821. Never enter a card number.")
        return value
