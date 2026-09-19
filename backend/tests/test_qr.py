import pytest
import uuid
from database_models import Patient

@pytest.fixture
def test_user_token(client, db):
    unique_email = f"qr_{uuid.uuid4().hex}@example.com"
    patient = Patient(
        name="QR",
        surname="User",
        email=unique_email,
        password_hash="fakehash",
        email_verified=True,
    )
    db.add(patient)
    db.commit()
    
    from services.auth_service import create_token
    token = create_token(patient.id, patient.email, patient.name, False)
    return token

def test_get_current_qr(client, test_user_token):
    resp = client.get(
        "/api/v1/qr/current",
        headers={"Authorization": f"Bearer {test_user_token}"}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "qr_hash" in data
    assert "public_url" in data
    assert "qr_svg" in data
    assert data["is_active"] is True

def test_regenerate_qr(client, test_user_token):
    resp1 = client.get(
        "/api/v1/qr/current",
        headers={"Authorization": f"Bearer {test_user_token}"}
    )
    hash1 = resp1.json()["qr_hash"]
    
    resp2 = client.post(
        "/api/v1/qr/regenerate",
        headers={"Authorization": f"Bearer {test_user_token}"}
    )
    assert resp2.status_code == 200
    hash2 = resp2.json()["qr_hash"]
    
    assert hash1 != hash2
