"""Error payloads. They never include submitted values or stack traces."""


def error_body(code: str, message: str, fields: list | None = None) -> dict:
    body = {"error": {"code": code, "message": message}}
    if fields:
        body["error"]["fields"] = fields
    return body


def safe_validation_fields(errors: list) -> list[dict]:
    out = []
    for e in errors:
        loc = [str(p) for p in e.get("loc", []) if p != "body"]
        out.append({"field": ".".join(loc) or "body", "message": e.get("msg", "Invalid value")})
    return out
