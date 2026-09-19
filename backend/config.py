import os

DB_PATH = os.getenv('DB_PATH', 'mediband.db')
DATABASE_URL = f'sqlite:///{DB_PATH}'

_jwt_secret = os.getenv('JWT_SECRET')
if not _jwt_secret:
    raise RuntimeError('JWT_SECRET no configurado. Define la variable de entorno JWT_SECRET')
JWT_SECRET = _jwt_secret
JWT_EXPIRATION_HOURS = int(os.getenv('JWT_EXPIRATION_HOURS', '24'))
JWT_ALGORITHM = 'HS256'

OPENWA_URL = os.getenv('OPENWA_URL')
OPENWA_TOKEN = os.getenv('OPENWA_TOKEN')

MEDIBAND_URL = os.getenv('MEDIBAND_URL', 'https://nuvimed.nerosystem.solutions')
MEDIBAND_API_PREFIX = '/api/v1'

ALLOWED_ORIGINS = [o.strip() for o in os.getenv(
    'ALLOWED_ORIGINS',
    'http://localhost:5173,http://localhost:3000,https://nuvimed.nerosystem.solutions',
).split(',') if o.strip()]

ENV = os.getenv('ENV', 'development')

AUDIO_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads', 'audio')
MAX_AUDIO_SIZE = 10 * 1024 * 1024
ALLOWED_AUDIO_EXTENSIONS = {'.webm', '.mp3', '.ogg', '.wav', '.m4a', '.aac'}
os.makedirs(AUDIO_DIR, exist_ok=True)

SMTP_HOST = os.getenv('SMTP_HOST', '')
SMTP_PORT = int(os.getenv('SMTP_PORT', '587'))
SMTP_USER = os.getenv('SMTP_USER', '')
SMTP_PASSWORD = os.getenv('SMTP_PASSWORD', '')
SMTP_FROM = os.getenv('SMTP_FROM', 'noreply@nuvimed.nerosystem.solutions')

REQUIRE_EMAIL_VERIFICATION = os.getenv(
    'REQUIRE_EMAIL_VERIFICATION',
    'true' if (SMTP_USER and SMTP_PASSWORD) else 'false',
).lower() in ('1', 'true', 'yes', 'on')

PHOTO_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads', 'photos')
MAX_PHOTO_SIZE = 5 * 1024 * 1024
ALLOWED_PHOTO_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
os.makedirs(PHOTO_DIR, exist_ok=True)

GOOGLE_CLIENT_ID = os.getenv('GOOGLE_CLIENT_ID', '')
