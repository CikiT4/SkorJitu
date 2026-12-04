from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.schemas.credit import CreditInput
from app.schemas.fraud import TransactionInput
from app.services.credit_service import analyze_credit
from app.services.fraud_service import analyze_transaction
from app.utils.errors import error_body
from ml.credit.ml_predict import credit_model
from ml.fraud.fraud_predict import FraudUnavailable, fraud_model

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health():
    return {"status": "ok", "credit_model": credit_model.status(), "fraud_model": fraud_model.status()}


@router.post("/analyze/self-check")
def self_check(payload: CreditInput):
    return analyze_credit(payload.model_dump(), "self")


@router.post("/analyze/company-risk")
def company_risk(payload: CreditInput):
    return analyze_credit(payload.model_dump(), "company")


@router.get("/transaction/model-status")
def model_status():
    return fraud_model.status()


@router.post("/analyze/transaction")
def transaction(payload: TransactionInput):
    try:
        return analyze_transaction(payload.model_dump(mode="json"))
    except FraudUnavailable as e:
        return JSONResponse(status_code=503, content=error_body(e.code, e.message))
