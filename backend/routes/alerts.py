from fastapi import APIRouter, Query, Depends
from database import get_db, parse_json_field
from database_models import Alert, Patient
from sqlalchemy.orm import Session
from routes.auth import get_current_user
from core.exceptions import unauthorized, forbidden, not_found, conflict, bad_request

router = APIRouter(prefix="/api/v1/alerts", tags=["alerts"])


@router.get("")
def list_alerts(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: str = Query(None),
    patient: Patient = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Alert).filter(Alert.patient_id == patient.id)
    if status:
        query = query.filter(Alert.status == status)
    
    total = query.count()
    offset = (page - 1) * limit
    
    alerts_rows = query.order_by(Alert.triggered_at.desc()).offset(offset).limit(limit).all()
    
    alerts = []
    for r in alerts_rows:
        notified = parse_json_field(r.notified_contacts, "notified_contacts")
        alerts.append({
            "id": r.id,
            "triggered_at": r.triggered_at,
            "location_address": r.location_address,
            "status": r.status,
            "notified_count": len(notified),
        })
    return {
        "alerts": alerts,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "pages": (total + limit - 1) // limit,
        },
    }


@router.get("/{alert_id}")
def get_alert_detail(alert_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.patient_id == patient.id).first()
    if alert is None:
        raise not_found("Alerta no encontrada")
    
    notified_contacts = parse_json_field(alert.notified_contacts, "notified_contacts")
    
    return {
        "id": alert.id,
        "patient_id": alert.patient_id,
        "qr_hash": alert.qr_hash,
        "triggered_at": alert.triggered_at,
        "location_lat": alert.location_lat,
        "location_lng": alert.location_lng,
        "location_address": alert.location_address,
        "scanner_ip": alert.scanner_ip,
        "scanner_user_agent": alert.scanner_user_agent,
        "status": alert.status,
        "notified_contacts": notified_contacts,
        "resolved_at": alert.resolved_at,
        "notes": alert.notes,
        "created_at": alert.created_at
    }
