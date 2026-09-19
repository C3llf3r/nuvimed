import logging
import time
import os
from logging.handlers import RotatingFileHandler
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from database import init_db
from config import ALLOWED_ORIGINS, ENV, DB_PATH, PHOTO_DIR
from core.limiter import limiter
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from routes.auth import router as auth_router
from routes.medical_profile import router as medical_profile_router
from routes.contacts import router as contacts_router
from routes.schedules import router as schedules_router
from routes.qr import router as qr_router
from routes.emergency import router as emergency_router
from routes.alerts import router as alerts_router
from routes.dashboard import router as dashboard_router
from routes.admin import router as admin_router
from routes.pets import router as pets_router

LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logs")
os.makedirs(LOG_DIR, exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler(),
        RotatingFileHandler(
            os.path.join(LOG_DIR, "mediband.log"),
            maxBytes=10*1024*1024,
            backupCount=5,
            encoding="utf-8",
        ),
    ]
)
logger = logging.getLogger("mediband")

_start_time = time.time()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    logger.info("MediBand API iniciada (env=%s)", ENV)
    yield


app = FastAPI(
    title="MediBand API",
    description="Sistema de alertas medicas via QR y WhatsApp",
    version="1.0.2",
    lifespan=lifespan,
    docs_url="/docs" if ENV == "development" else None,
    redoc_url="/redoc" if ENV == "development" else None,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Permissions-Policy"] = "geolocation=(self), microphone=()"
    return response


if os.path.isdir(PHOTO_DIR):
    app.mount("/uploads/photos", StaticFiles(directory=PHOTO_DIR), name="photos")


app.include_router(auth_router)
app.include_router(medical_profile_router)
app.include_router(contacts_router)
app.include_router(schedules_router)
app.include_router(qr_router)
app.include_router(emergency_router)
app.include_router(alerts_router)
app.include_router(dashboard_router)
app.include_router(admin_router)
app.include_router(pets_router)


@app.get("/api/v1/health")
def health():
    uptime_secs = int(time.time() - _start_time)
    hours, remainder = divmod(uptime_secs, 3600)
    minutes, seconds = divmod(remainder, 60)

    db_ok = False
    try:
        from database import engine
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception as e:
        logger.error(f"Healthcheck DB error: {e}")

    return {
        "status": "ok",
        "version": "1.0.2",
        "uptime": f"{hours}h {minutes}m {seconds}s",
        "uptime_seconds": uptime_secs,
        "database": "connected" if db_ok else "error",
        "environment": ENV,
    }
