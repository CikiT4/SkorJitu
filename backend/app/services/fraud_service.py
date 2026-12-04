from ml.fraud.fraud_predict import fraud_model


def input_observations(t: dict) -> list[dict]:
    """Plain facts about the entered data. No thresholds and no scoring."""
    notes = []
    if t["ip_country"] != t["transaction_country"]:
        notes.append(f"IP country ({t['ip_country']}) differs from transaction country ({t['transaction_country']}).")
    if t["issuer_country"] != t["transaction_country"]:
        notes.append(f"Issuer country ({t['issuer_country']}) differs from transaction country ({t['transaction_country']}).")
    if not t["card_present"]:
        notes.append("The card was not physically present.")
    if t["failed_attempts_24h"] > 0:
        notes.append(f"Failed attempts in the last 24 hours: {t['failed_attempts_24h']}.")
    if t["average_amount"] > 0:
        notes.append(f"Amount is {t['amount'] / t['average_amount']:.1f} times the entered average.")
    return [{"source": "input", "text": n} for n in notes]


def analyze_transaction(transaction: dict, model=fraud_model) -> dict:
    """Raises FraudUnavailable. There is no fallback prediction."""
    result = model.predict(transaction)
    return {
        "prediction": {"label": result["label"], "raw_class": result["raw_class"],
                       "risk_class": None,
                       "note": "A model indication, not proof of fraud."},
        "risk_indicators": input_observations(transaction),
        "explanation": result["explanation"],
        "metadata": {"model_status": "ready", "stored": False, "summary": {
            k: transaction[k] for k in ("amount", "currency", "channel", "transaction_country", "card_type")}},
    }
