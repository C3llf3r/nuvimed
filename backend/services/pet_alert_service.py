import json
from datetime import datetime
from services.whatsapp_service import send_pet_alert_whatsapp


def process_pet_background_notifications(alert_id, contacts_to_notify, pet: dict, location_link, medical_info):
    from database import SessionLocal
    from database_models import PetAlert

    db = SessionLocal()
    notified = []
    for contact in contacts_to_notify:
        ok = send_pet_alert_whatsapp(
            contact.get("phone", ""),
            pet.get("name", ""),
            location_link,
            medical_info,
            alert_id,
            contact.get("name", ""),
            contact.get("relationship", ""),
        )
        notified.append({
            "contact_id": contact.get("id"),
            "name": contact.get("name", ""),
            "phone": contact.get("phone", ""),
            "notified_at": datetime.utcnow().isoformat(),
            "method": "whatsapp",
            "status": "delivered" if ok else "failed",
        })
    alert = db.query(PetAlert).filter(PetAlert.id == alert_id).first()
    if alert:
        alert.status = "notified" if any(n["status"] == "delivered" for n in notified) else "pending"
        alert.notified_contacts = json.dumps(notified, ensure_ascii=False)
        db.commit()
    db.close()