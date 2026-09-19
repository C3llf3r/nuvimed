import pytest
from unittest.mock import patch
from database_models import Patient

@pytest.fixture
def mock_email():
    with patch("routes.auth.send_verification_email") as mock:
        yield mock

def test_register_and_login(client, db, mock_email):
    # Test Register
    reg_data = {
        "name": "Test",
        "surname": "User",
        "email": "testuser@example.com",
        "password": "Password123!",
        "phone": "123456789",
        "country_code": "+1"
    }
    resp = client.post("/api/v1/auth/register", json=reg_data)
    assert resp.status_code == 201
    data = resp.json()
    assert "token" in data
    assert data["email"] == "testuser@example.com"
    
    mock_email.assert_called_once()
    
    # Check if patient is created
    patient = db.query(Patient).filter(Patient.email == "testuser@example.com").first()
    assert patient is not None
    assert patient.email_verified is False
    
    # Before logging in, simulate email verification
    patient.email_verified = True
    db.commit()

    # Test Login
    login_data = {
        "email": "testuser@example.com",
        "password": "Password123!"
    }
    resp = client.post("/api/v1/auth/login", json=login_data)
    assert resp.status_code == 200
    data = resp.json()
    assert "token" in data
    assert data["patient"]["email"] == "testuser@example.com"
    
    token = data["token"]
    
    # Test Get Profile
    resp = client.get("/api/v1/auth/profile", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["email"] == "testuser@example.com"

def test_register_duplicate(client, mock_email):
    # Test Register duplicate email
    reg_data = {
        "name": "Test",
        "surname": "User",
        "email": "testuser2@example.com",
        "password": "Password123!",
        "phone": "123456789",
        "country_code": "+1"
    }
    resp = client.post("/api/v1/auth/register", json=reg_data)
    assert resp.status_code == 201
    
    resp = client.post("/api/v1/auth/register", json=reg_data)
    assert resp.status_code == 409
    
def test_login_invalid(client):
    login_data = {
        "email": "invalid@example.com",
        "password": "wrong"
    }
    resp = client.post("/api/v1/auth/login", json=login_data)
    assert resp.status_code == 401
