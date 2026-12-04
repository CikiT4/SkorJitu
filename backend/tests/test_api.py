import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from tests.test_credit import BASE  # noqa: E402
from tests.test_fraud import TX  # noqa: E402

client = TestClient(app)


def test_health_and_status():
    assert client.get("/api/v1/health").json()["status"] == "ok"
    assert "available" in client.get("/api/v1/transaction/model-status").json()


@pytest.mark.parametrize("path", ["self-check", "company-risk"])
def test_credit_endpoints(path):
    body = client.post(f"/api/v1/analyze/{path}", json=BASE).json()
    assert set(body) == {"ojk", "risk", "summary", "metadata"}


def test_validation_does_not_echo_input():
    r = client.post("/api/v1/analyze/self-check", json={**BASE, "monthly_income": -987654})
    assert r.status_code == 422 and "987654" not in r.text


def test_fraud_unavailable_is_503():
    if client.get("/api/v1/transaction/model-status").json()["available"]:
        pytest.skip("a real fraud model is installed")
    r = client.post("/api/v1/analyze/transaction", json=TX)
    assert r.status_code == 503 and "prediction" not in r.json()


def test_cors_restricted():
    r = client.get("/api/v1/health", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in r.headers
