import pytest
import uuid
from unittest.mock import patch
from database_models import Patient, QRCode, MedicalProfile

@pytest.fixture
def emergency_data(db):
    patient = Patient(
        name="Emergency",
        surname="User",
        email=f"emerg_{uuid.uuid4().hex}@example.com",
        password_hash="fakehash",
        email_verified=True,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    
    mp = MedicalProfile(patient_id=patient.id, blood_type="A-")
    db.add(mp)
    
    qr_hash = uuid.uuid4().hex
    qr = QRCode(patient_id=patient.id, qr_hash=qr_hash, is_active=True)
    db.add(qr)
    db.commit()
    
    return {"qr_hash": qr_hash, "patient_id": patient.id}

def test_get_emergency_profile(client, emergency_data):
    qr_hash = emergency_data["qr_hash"]
    resp = client.get(f"/api/v1/e/{qr_hash}")
    assert resp.status_code == 200
    data = resp.json()
    assert data["patient"]["name"] == "Emergency"
    assert data["medical"]["blood_type"] == "A-"

@patch("routes.emergency.process_background_notifications")
def test_trigger_alert(mock_process, client, emergency_data):
    qr_hash = emergency_data["qr_hash"]
    payload = {
        "location_lat": 1.23,
        "location_lng": 4.56,
        "scanner_note": "Test emergency"
    }
    resp = client.post(f"/api/v1/e/{qr_hash}/alert", json=payload)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "pending"
    assert "alert_id" in data
    
    mock_process.assert_called_once()
    
    # Check alert details
    alert_id = data["alert_id"]
    resp = client.get(f"/api/v1/e/{qr_hash}/alert/{alert_id}")
    assert resp.status_code == 200
    alert_data = resp.json()
    assert alert_data["status"] == "pending"
    assert alert_data["description"] == "Test emergency"
