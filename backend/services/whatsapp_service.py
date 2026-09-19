import logging
import httpx
from config import OPENWA_URL, OPENWA_TOKEN

logger = logging.getLogger("mediband")


def send_alert_whatsapp(
    contact_phone: str,
    patient_name: str,
    patient_surname: str,
    location_link: str,
    medical_info: str,
    alert_id: int,
    contact_name: str = "",
    contact_relationship: str = "",
) -> bool:
    message = (
        f"ALERTA MEDIBAND\n"
        f"{patient_name} {patient_surname} necesita ayuda.\n\n"
        f"Ubicacion: {location_link}\n"
        f"{medical_info}\n\n"
        f"Contacto: {contact_name} ({contact_relationship})\n"
        f"{contact_phone}\n\n"
        f"ID de alerta: MED-{alert_id}"
    )

    if not OPENWA_URL:
        logger.info(f"[DEV] WhatsApp a {contact_phone}: {message}")
        return True

    if not OPENWA_TOKEN:
        logger.warning("OPENWA_TOKEN no configurado - las alertas podrian no enviarse")

    try:
        headers = {"Content-Type": "application/json"}
        if OPENWA_TOKEN:
            headers["Authorization"] = f"Bearer {OPENWA_TOKEN}"
        payload = {
            "phone": contact_phone,
            "message": message,
        }
        with httpx.Client(timeout=10) as client:
            resp = client.post(f"{OPENWA_URL}/send-text", json=payload, headers=headers)
            resp.raise_for_status()
        logger.info(f"WhatsApp enviado a {contact_phone}: OK")
        return True
    except Exception as e:
        logger.error(f"Error enviando WhatsApp a {contact_phone}: {e}")
        return False


def send_pet_alert_whatsapp(
    contact_phone: str,
    pet_name: str,
    location_link: str,
    medical_info: str,
    alert_id: int,
    contact_name: str = "",
    contact_relationship: str = "",
) -> bool:
    message = (
        f"ALERTA MASCOTA NUVIMED\n"
        f"Tu mascota {pet_name} necesita ayuda.\n\n"
        f"Ubicacion: {location_link}\n"
        f"{medical_info}\n\n"
        f"Contacto: {contact_name} ({contact_relationship})\n"
        f"{contact_phone}\n\n"
        f"ID de alerta: PET-{alert_id}"
    )

    if not OPENWA_URL:
        logger.info(f"[DEV] WhatsApp a {contact_phone}: {message}")
        return True

    if not OPENWA_TOKEN:
        logger.warning("OPENWA_TOKEN no configurado - las alertas podrian no enviarse")

    try:
        headers = {"Content-Type": "application/json"}
        if OPENWA_TOKEN:
            headers["Authorization"] = f"Bearer {OPENWA_TOKEN}"
        payload = {
            "phone": contact_phone,
            "message": message,
        }
        with httpx.Client(timeout=10) as client:
            resp = client.post(f"{OPENWA_URL}/send-text", json=payload, headers=headers)
            resp.raise_for_status()
        logger.info(f"WhatsApp mascota enviado a {contact_phone}: OK")
        return True
    except Exception as e:
        logger.error(f"Error enviando WhatsApp mascota a {contact_phone}: {e}")
        return False