import hashlib
import jwt
import datetime
import json
from fastapi import APIRouter, Depends, HTTPException, Header, status
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import Doctor, Appointment, Shop, Product, CustomerRequirement, Customer, CustomerNotification

router = APIRouter(prefix="/api/doctor", tags=["Doctor & Optometrist Portal"])

SECRET_KEY = "smartframe-optical-b2b-secret-key-2026"
ALGORITHM = "HS256"

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()

def create_doctor_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_doctor(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> Doctor:
    if not authorization:
        raise HTTPException(status_code=401, detail="Doctor authentication required. Please log in with your Doctor account.")
    
    token = authorization.replace("Bearer ", "").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Doctor authentication required: Missing Bearer token.")
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        doctor_id = payload.get("doctor_id") or payload.get("optometrist_id")
        if not doctor_id:
            raise HTTPException(status_code=401, detail="Invalid token payload: Missing doctor ID.")
        doc = db.query(Doctor).filter(Doctor.id == doctor_id, Doctor.is_active == True).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Doctor account not found or deactivated.")
        return doc
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Doctor session has expired. Please log in again.")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired doctor session token. Please log in again.")

class DoctorRegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    mobile: Optional[str] = "9800000000"
    specialization: Optional[str] = "Consultant Optometrist"
    qualification: Optional[str] = "B.Optom"
    registration_number: Optional[str] = None
    shop_id: Optional[int] = None

class DoctorLoginRequest(BaseModel):
    email: str
    password: str

class AppointmentStatusUpdate(BaseModel):
    status: str # 'Confirmed' or 'Rejected'
    notes: Optional[str] = None

def unpack_frames(raw_json: Optional[str]) -> List[dict]:
    if not raw_json:
        return []
    try:
        data = json.loads(raw_json)
        return data if isinstance(data, list) else []
    except Exception:
        return []

@router.post("/register", status_code=201)
def doctor_register(req: DoctorRegisterRequest, db: Session = Depends(get_db)):
    """Register a new doctor/optometrist account with unique email validation and persistent storage."""
    clean_name = (req.name or "").strip()
    clean_email = (req.email or "").lower().strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Doctor name is required.")
    if not clean_email or "@" not in clean_email:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if not req.password or len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

    existing = db.query(Doctor).filter(Doctor.email == clean_email).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail="A Doctor/Optometrist account with this email is already registered. Please log in instead."
        )

    target_shop = None
    if req.shop_id:
        target_shop = db.query(Shop).filter(Shop.id == req.shop_id).first()
    if not target_shop:
        target_shop = db.query(Shop).order_by(Shop.id.asc()).first()

    new_doc = Doctor(
        name=clean_name,
        email=clean_email,
        mobile=(req.mobile or "9800000000").strip(),
        specialization=(req.specialization or "Consultant Optometrist").strip(),
        qualification=(req.qualification or "B.Optom").strip(),
        registration_number=req.registration_number.strip() if req.registration_number else None,
        password_hash=hash_password(req.password),
        shop_id=target_shop.id if target_shop else None,
        is_available=True,
        is_active=True
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)

    token = create_doctor_token({
        "doctor_id": new_doc.id,
        "email": new_doc.email,
        "role": "doctor"
    })
    shop_name = new_doc.shop.shop_name if new_doc.shop else "EyeReach Partner Store"

    return {
        "status": "success",
        "message": f"Doctor account created successfully! Welcome, {new_doc.name}.",
        "token": token,
        "role": "doctor",
        "doctor": {
            "id": new_doc.id,
            "name": new_doc.name,
            "email": new_doc.email,
            "mobile": new_doc.mobile,
            "specialization": new_doc.specialization,
            "qualification": new_doc.qualification,
            "registration_number": new_doc.registration_number,
            "shop_id": new_doc.shop_id,
            "shop_name": shop_name
        }
    }

@router.post("/login")
def doctor_login(req: DoctorLoginRequest, db: Session = Depends(get_db)):
    """Authenticate optometrist/doctor with email and password."""
    doctor = db.query(Doctor).filter(
        Doctor.email == req.email.lower().strip(),
        Doctor.is_active == True
    ).first()

    if not doctor or doctor.password_hash != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Invalid doctor email or password.")

    token = create_doctor_token({
        "doctor_id": doctor.id,
        "email": doctor.email,
        "role": "doctor"
    })

    shop_name = doctor.shop.shop_name if doctor.shop else "EyeReach Partner Store"

    return {
        "status": "success",
        "message": f"Welcome back, {doctor.name}!",
        "token": token,
        "role": "doctor",
        "doctor": {
            "id": doctor.id,
            "name": doctor.name,
            "email": doctor.email,
            "mobile": doctor.mobile,
            "specialization": doctor.specialization,
            "qualification": doctor.qualification,
            "registration_number": doctor.registration_number,
            "shop_id": doctor.shop_id,
            "shop_name": shop_name
        }
    }

@router.get("/me")
def get_doctor_profile(current_doctor: Doctor = Depends(get_current_doctor)):
    """Get authenticated doctor's profile and linked shop details."""
    shop_info = None
    if current_doctor.shop:
        shop_info = {
            "id": current_doctor.shop.id,
            "shop_name": current_doctor.shop.shop_name,
            "owner_name": current_doctor.shop.owner_name,
            "shop_address": current_doctor.shop.shop_address,
            "mobile_number": current_doctor.shop.mobile_number
        }

    return {
        "status": "success",
        "doctor": {
            "id": current_doctor.id,
            "name": current_doctor.name,
            "email": current_doctor.email,
            "mobile": current_doctor.mobile,
            "specialization": current_doctor.specialization,
            "qualification": current_doctor.qualification,
            "registration_number": current_doctor.registration_number,
            "shop_id": current_doctor.shop_id,
            "shop": shop_info
        }
    }

@router.get("/appointments")
def list_doctor_appointments(
    status_filter: Optional[str] = None, # 'Pending', 'Confirmed', 'Rejected', or None for all
    current_doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db)
):
    """
    List appointments strictly assigned to this doctor.
    Includes patient biometrics and selected frames for home visit trial.
    """
    query = db.query(Appointment).filter(Appointment.doctor_id == current_doctor.id)

    if status_filter and status_filter.strip().lower() != "all":
        query = query.filter(Appointment.status.ilike(status_filter.strip()))

    appts = query.order_by(Appointment.created_at.desc()).all()

    results = []
    for a in appts:
        selected_frames = unpack_frames(a.selected_frames_json)
        results.append({
            "id": a.id,
            "appointment_id": a.appointment_id,
            "appointment_type": a.appointment_type,
            "full_name": a.full_name,
            "mobile_number": a.mobile_number,
            "email": a.email,
            "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time,
            "home_address": a.home_address,
            "purpose": a.purpose,
            "additional_message": a.additional_message,
            "status": a.status,
            "doctor_notes": a.doctor_notes,
            "created_at": a.created_at.strftime("%d %b %Y, %I:%M %p") if a.created_at else "",
            # Process 6 fields
            "has_prescription": a.has_prescription,
            "prescription_file_url": a.prescription_file,
            "prescription_data": json.loads(a.prescription_data_json) if a.prescription_data_json else None,
            "raw_ocr": json.loads(a.raw_ocr_json) if a.raw_ocr_json else None,
            "verification_status": a.verification_status or ("Awaiting Optometrist Verification" if a.has_prescription else None),
            "verified_by_doctor_name": a.verified_by_doctor_name,
            "verified_at": a.verified_at.strftime("%d %b %Y, %I:%M %p") if a.verified_at else None,
            # Selected Spectacle Frames to bring for Home Visit
            "selected_frames": selected_frames,
            "selected_frames_count": len(selected_frames),
            # Biometric Face Analysis Data
            "biometrics": {
                "face_shape": a.face_shape,
                "ipd_mm": a.ipd_mm,
                "eye_shape": a.eye_shape,
                "face_width_mm": a.face_width_mm,
                "face_length_mm": a.face_length_mm,
                "jaw_width_mm": a.jaw_width_mm,
                "skin_tone": a.skin_tone,
                "undertone": a.undertone,
                "head_circumference_cm": a.head_circumference_cm,
                "face_sketch_image": a.face_sketch_image,
                "face_analysis_summary": a.face_analysis_summary
            }
        })

    return {
        "status": "success",
        "doctor_name": current_doctor.name,
        "total_appointments": len(results),
        "appointments": results
    }

@router.get("/appointments/{id}")
def get_doctor_appointment_detail(
    id: int,
    current_doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db)
):
    """View specific appointment details assigned to this doctor."""
    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.doctor_id == current_doctor.id
    ).first()

    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found or not assigned to you.")

    selected_frames = unpack_frames(appt.selected_frames_json)

    return {
        "status": "success",
        "appointment": {
            "id": appt.id,
            "appointment_id": appt.appointment_id,
            "appointment_type": appt.appointment_type,
            "full_name": appt.full_name,
            "mobile_number": appt.mobile_number,
            "email": appt.email,
            "appointment_date": appt.appointment_date,
            "appointment_time": appt.appointment_time,
            "home_address": appt.home_address,
            "purpose": appt.purpose,
            "additional_message": appt.additional_message,
            "status": appt.status,
            "doctor_notes": appt.doctor_notes,
            "created_at": appt.created_at.strftime("%d %b %Y, %I:%M %p") if appt.created_at else "",
            # Process 6 fields
            "has_prescription": appt.has_prescription,
            "prescription_file_url": appt.prescription_file,
            "prescription_data": json.loads(appt.prescription_data_json) if appt.prescription_data_json else None,
            "raw_ocr": json.loads(appt.raw_ocr_json) if appt.raw_ocr_json else None,
            "verification_status": appt.verification_status or ("Awaiting Optometrist Verification" if appt.has_prescription else None),
            "verified_by_doctor_name": appt.verified_by_doctor_name,
            "verified_at": appt.verified_at.strftime("%d %b %Y, %I:%M %p") if appt.verified_at else None,
            "selected_frames": selected_frames,
            "selected_frames_count": len(selected_frames),
            "biometrics": {
                "face_shape": appt.face_shape,
                "ipd_mm": appt.ipd_mm,
                "eye_shape": appt.eye_shape,
                "face_width_mm": appt.face_width_mm,
                "face_length_mm": appt.face_length_mm,
                "jaw_width_mm": appt.jaw_width_mm,
                "skin_tone": appt.skin_tone,
                "undertone": appt.undertone,
                "head_circumference_cm": appt.head_circumference_cm,
                "face_sketch_image": appt.face_sketch_image,
                "face_analysis_summary": appt.face_analysis_summary
            }
        }
    }

@router.put("/appointments/{id}/status")
def update_appointment_status(
    id: int,
    req: AppointmentStatusUpdate,
    current_doctor: Doctor = Depends(get_current_doctor),
    db: Session = Depends(get_db)
):
    """
    Doctor reviews and approves or rejects an assigned appointment.
    Changes status:
      - 'Confirmed' if approved
      - 'Rejected' if rejected
    Saves in the backend database.
    """
    valid_statuses = ["Confirmed", "Rejected", "Pending", "Completed"]
    new_status = req.status.strip().capitalize()
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{req.status}'. Must be 'Confirmed' or 'Rejected'."
        )

    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.doctor_id == current_doctor.id
    ).first()

    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found or not assigned to you.")

    appt.status = new_status
    appt.visit_status = new_status
    if req.notes is not None:
        appt.doctor_notes = req.notes.strip()

    db.commit()
    db.refresh(appt)

    # Sync AppointmentConfirmationReceipt & CustomerNotification back to Customer Dashboard
    receipt_num = None
    try:
        if new_status == "Confirmed":
            from .receipts import get_or_create_appointment_receipt
            rcpt = get_or_create_appointment_receipt(db, appt, appt.shop)
            receipt_num = rcpt.receipt_number if rcpt else None

        clean_mob = "".join(ch for ch in (appt.mobile_number or "") if ch.isdigit())[-10:]
        cust = db.query(Customer).filter(
            (Customer.mobile.endswith(clean_mob) if clean_mob else False) | (Customer.email == appt.email)
        ).first()
        if cust:
            action_text = "approved & confirmed" if new_status == "Confirmed" else ("declined" if new_status == "Rejected" else f"updated to {new_status}")
            msg = f"Optometrist {current_doctor.name} has {action_text} your appointment #{appt.appointment_id} for {appt.appointment_date} at {appt.appointment_time}."
            if receipt_num:
                msg += f" Confirmation Receipt: {receipt_num}."
            notif = CustomerNotification(
                customer_id=cust.id,
                shop_id=appt.shop_id or current_doctor.shop_id,
                title=f"Appointment {new_status}",
                message=msg,
                notification_type="vision_test",
                reference_id=appt.appointment_id
            )
            db.add(notif)
            db.commit()
    except Exception:
        pass

    action_label = "approved" if new_status == "Confirmed" else "rejected" if new_status == "Rejected" else "updated"

    return {
        "status": "success",
        "message": f"Appointment {appt.appointment_id} has been {action_label} successfully.",
        "appointment_id": appt.appointment_id,
        "new_status": appt.status,
        "receipt_number": receipt_num,
        "doctor_notes": appt.doctor_notes
    }

def get_current_doctor_strict(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> Doctor:
    """
    Strict optometrist authentication dependency.
    Does NOT fall back to default doctors. Raises 401 if missing/invalid, and 403 if called by a non-doctor.
    """
    if not authorization:
        raise HTTPException(status_code=401, detail="Optometrist authentication required: Missing Authorization header.")

    token = authorization.replace("Bearer ", "").strip()
    if not token:
        raise HTTPException(status_code=401, detail="Optometrist authentication required: Empty Bearer token.")

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        doctor_id = payload.get("doctor_id") or payload.get("optometrist_id")
        role = payload.get("role", "")
        shop_id = payload.get("shop_id")
        customer_id = payload.get("customer_id")
        if role == "shop_owner" or (shop_id and not doctor_id):
            raise HTTPException(status_code=403, detail="Forbidden: Shop Owners cannot perform clinical optometrist verifications.")
        if role == "customer" or (customer_id and not doctor_id):
            raise HTTPException(status_code=403, detail="Forbidden: Customers cannot perform clinical optometrist verifications.")
        if not doctor_id:
            raise HTTPException(status_code=401, detail="Invalid doctor token payload: Missing doctor identity.")
        doc = db.query(Doctor).filter(Doctor.id == doctor_id, Doctor.is_active == True).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Doctor account not found or deactivated.")
        return doc
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired optometrist authentication token.")

class PrescriptionVerificationRequest(BaseModel):
    status: str # "Verified by Optometrist" or "Rejected / Correction Required"
    notes: Optional[str] = None

@router.put("/appointments/{id}/verify-prescription")
def verify_appointment_prescription(
    id: int,
    req: PrescriptionVerificationRequest,
    current_doctor: Doctor = Depends(get_current_doctor_strict),
    db: Session = Depends(get_db)
):
    """
    Optometrist clinical verification of appointment prescription.
    Enforces that only an authorized optometrist assigned to this appointment can verify.
    Shop owners and AI/OCR are strictly forbidden from clinically verifying.
    """
    appt = db.query(Appointment).filter(Appointment.id == id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    if not appt.doctor_id or appt.doctor_id != current_doctor.id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not the assigned optometrist for this appointment.")

    if appt.shop_id and current_doctor.shop_id and current_doctor.shop_id != appt.shop_id:
        raise HTTPException(status_code=403, detail="Forbidden: Optometrist does not belong to the optical store handling this appointment.")

    valid_statuses = ["Verified by Optometrist", "Rejected / Correction Required", "Awaiting Optometrist Verification"]
    if req.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{req.status}'. Must be one of: {valid_statuses}")

    appt.verification_status = req.status
    appt.verified_by_doctor_id = current_doctor.id
    appt.verified_by_doctor_name = current_doctor.name
    appt.verified_at = datetime.datetime.utcnow()
    if req.notes:
        appt.doctor_notes = ((appt.doctor_notes or "") + f"\n[Optometrist Verification]: {req.notes}").strip()

    db.commit()
    db.refresh(appt)

    return {
        "status": "success",
        "message": f"Prescription has been clinically marked as '{req.status}' by Optometrist {current_doctor.name}.",
        "verification_status": appt.verification_status,
        "verified_by_doctor_name": current_doctor.name,
        "verified_at": appt.verified_at.strftime("%Y-%m-%d %H:%M:%S"),
        "doctor_notes": req.notes
    }

@router.put("/prescriptions/{requirement_id}/verify")
def verify_requirement_prescription(
    requirement_id: int,
    req: PrescriptionVerificationRequest,
    current_doctor: Doctor = Depends(get_current_doctor_strict),
    db: Session = Depends(get_db)
):
    """Optometrist clinical verification of customer requirement prescription."""
    r = db.query(CustomerRequirement).filter(CustomerRequirement.id == requirement_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Customer requirement not found.")

    if r.target_shop_id and current_doctor.shop_id and current_doctor.shop_id != r.target_shop_id:
        raise HTTPException(status_code=403, detail="Forbidden: Optometrist does not belong to the optical store handling this requirement.")

    appt = None
    if r.prescription_file_url:
        safe_rx = r.prescription_file_url.split("/")[-1]
        appt = db.query(Appointment).filter(Appointment.prescription_file.like(f"%{safe_rx}%")).first()

    if not appt or not appt.doctor_id or appt.doctor_id != current_doctor.id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not the assigned optometrist for this requirement prescription.")

    valid_statuses = ["Verified by Optometrist", "Rejected / Correction Required", "Awaiting Optometrist Verification"]
    if req.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{req.status}'. Must be one of: {valid_statuses}")

    r.verification_status = req.status
    r.verified_by_doctor_id = current_doctor.id
    r.verified_by_doctor_name = current_doctor.name
    r.verified_at = datetime.datetime.utcnow()
    r.doctor_verification_notes = req.notes

    if appt:
        appt.verification_status = req.status
        appt.verified_by_doctor_id = current_doctor.id
        appt.verified_by_doctor_name = current_doctor.name
        appt.verified_at = r.verified_at
        if req.notes:
            appt.doctor_notes = ((appt.doctor_notes or "") + f"\n[Optometrist Verification]: {req.notes}").strip()

    db.commit()
    db.refresh(r)

    return {
        "status": "success",
        "message": f"Prescription requirement #{r.id} clinically marked as '{req.status}' by Optometrist {current_doctor.name}.",
        "verification_status": r.verification_status,
        "verified_by_doctor_name": current_doctor.name,
        "verified_at": r.verified_at.strftime("%Y-%m-%d %H:%M:%S"),
        "doctor_notes": req.notes
    }
