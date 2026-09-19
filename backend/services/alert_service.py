import json
import logging
from datetime import datetime
from database import SessionLocal
from database_models import Alert
from services.whatsapp_service import send_alert_whatsapp

logger = logging.getLogger("mediband")


def process_background_notifications(alert_id: int, contacts_to_notify: list, patient: dict, location_link: str, medical_info: str):
    db = SessionLocal()
    try:
        now = datetime.now()
        notified = []
        for contact in contacts_to_notify:
            success = send_alert_whatsapp(
                contact_phone=contact["phone"],
                patient_name=patient["name"],
                patient_surname=patient["surname"],
                location_link=location_link,
                medical_info=medical_info,
                alert_id=alert_id,
                contact_name=contact.get("name", ""),
                contact_relationship=contact.get("relationship", ""),
            )
            notified.append({
                "contact_id": contact["id"],
                "name": contact["name"],
                "phone": contact["phone"],
                "notified_at": now.isoformat(),
                "method": "whatsapp",
                "status": "delivered" if success else "failed",
            })
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if alert:
            alert.status = "notified" if notified else "pending"
            alert.notified_contacts = json.dumps(notified)
            db.commit()
    finally:
        db.close()
