import pytest
from database_models import Patient

import uuid

@pytest.fixture
def test_user_token(client, db):
    unique_email = f"profile_{uuid.uuid4().hex}@example.com"
    # Create test user
    patient = Patient(
        name="Profile",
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

def test_get_medical_profile_empty(client, test_user_token):
    resp = client.get(
        "/api/v1/medical-profile",
        headers={"Authorization": f"Bearer {test_user_token}"}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["blood_type"] is None

def test_upsert_medical_profile(client, test_user_token):
    payload = {
        "blood_type": "O+",
        "allergies": ["Peanuts"],
        "medical_conditions": ["Asthma"],
        "medications": ["Inhaler"],
        "surgeries": [],
        "organ_donor": True,
        "emergency_notes": "Call mom",
        "has_medical_insurance": True,
        "insurance_provider": "OSDE",
        "insurance_number": "123456"
    }
    resp = client.put(
        "/api/v1/medical-profile",
        headers={"Authorization": f"Bearer {test_user_token}"},
        json=payload
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    
    resp_get = client.get(
        "/api/v1/medical-profile",
        headers={"Authorization": f"Bearer {test_user_token}"}
    )
    data = resp_get.json()
    assert data["blood_type"] == "O+"
    assert data["allergies"] == ["Peanuts"]
    assert data["organ_donor"] is True

