from fastapi.testclient import TestClient

from app.main import app


def test_health_reports_ok_and_an_empty_database():
    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "users": 0}
