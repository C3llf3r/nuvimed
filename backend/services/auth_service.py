import bcrypt
import jwt
import uuid
from datetime import datetime, timedelta, timezone
from config import JWT_SECRET, JWT_EXPIRATION_HOURS, JWT_ALGORITHM


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def create_token(patient_id: int, email: str, name: str = "", is_admin: bool = False) -> str:
    payload = {
        "sub": str(patient_id),
        "email": email,
        "name": name,
        "is_admin": is_admin,
        "jti": uuid.uuid4().hex,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])

