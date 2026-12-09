import os
import base64
import datetime
import random
import re
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..db.database import get_db
from ..db.models import Appointment, Doctor, Product, Customer, CustomerNotification, Shop
from ..utils.status_history import unpack_status_history, append_status_history

router = APIRouter(prefix="/api/appointments", tags=["EyeReach Appointments"])

HOME_TEST_LOCATION_FEES = {
    "metro_core": {"label": "Metro Core / City Center (0–5 km)", "fee": 199.0},
    "suburban": {"label": "Suburban / City Limits (5–15 km)", "fee": 299.0},
    "extended_suburbs": {"label": "Extended Suburbs (15–25 km)", "fee": 399.0},
    "outer_region": {"label": "Outer Region / Outskirts (25+ km)", "fee": 499.0},
}

def resolve_home_test_fee(location_zone: Optional[str], fallback_fee: Optional[float] = None) -> float:
    key = (location_zone or "").strip().lower()
    if key in HOME_TEST_LOCATION_FEES:
        return float(HOME_TEST_LOCATION_FEES[key]["fee"])
    if fallback_fee is not None and fallback_fee > 0:
        return float(fallback_fee)
    return 299.0

class FaceAnalysisData(BaseModel):
    face_shape: Optional[str] = None
    face_shape_confidence: Optional[float] = None
    ipd_mm: Optional[float] = None
    eye_shape: Optional[str] = None
    face_width_mm: Optional[float] = None
    face_length_mm: Optional[float] = None
    jaw_width_mm: Optional[float] = None
    skin_tone: Optional[str] = None
    undertone: Optional[str] = None
    head_circumference_cm: Optional[float] = None
    face_sketch_image: Optional[str] = None # Base64 or image URL
    face_analysis_summary: Optional[str] = None

class AppointmentCreate(BaseModel):
    appointment_type: str = Field(default="home_testing", description="'home_testing' (Home Testing / Home Visit Appointment)")
    full_name: str = Field(..., min_length=2, description="Full Name of the patient/client")
    mobile_number: str = Field(..., min_length=7, description="Contact phone number")
    email: str = Field(..., min_length=5, description="Contact email address")
    appointment_date: str = Field(..., description="Selected appointment date in YYYY-MM-DD")
    appointment_time: str = Field(..., description="Selected appointment time (e.g. 10:30 AM)")
    meeting_mode: Optional[str] = Field(None, description="'Online' or 'In Person' (deprecated)")
    home_address: Optional[str] = Field(None, description="Full home address (required for home testing)")
    purpose: str = Field(..., min_length=2, description="Purpose of Meeting or Type of Test")
    additional_message: Optional[str] = Field(None, description="Optional extra message or health notes")
    service_location_zone: Optional[str] = Field(default="suburban", description="Location tier for home eye test fee calculation")
    consultation_fee: Optional[float] = Field(default=None, description="Home eye test cost alone (frames brought for free trial)")
    payment_method: Optional[str] = Field(default="Cash / UPI on Visit", description="Payment method for home eye test fee")
    shop_id: Optional[int] = Field(None, description="Target optical shop ID selected by the customer")
    customer_id: Optional[int] = Field(None, description="Authenticated customer ID")
    face_analysis: Optional[FaceAnalysisData] = Field(None, description="Automatically populated face analysis and sketch results")
    selected_frames: Optional[List[dict]] = Field(default_factory=list, description="Frames selected by customer from My Frame Picks to try at home")

class AppointmentResponse(BaseModel):
    id: int
    appointment_id: str
    appointment_type: str
    appointment_type_label: str
    full_name: str
    mobile_number: str
    email: str
    appointment_date: str
    appointment_time: str
    meeting_mode: Optional[str] = None
    home_address: Optional[str] = None
    purpose: str
    additional_message: Optional[str] = None
    status: str
    visit_status: Optional[str] = None
    created_at: str
    consultation_fee: Optional[float] = 299.0
    payment_method: Optional[str] = "Cash / UPI on Visit"
    payment_status: Optional[str] = "Pending"
    service_location_zone: Optional[str] = None
    
    # Selected frames from My Frame Picks to try at home
    selected_frames: Optional[List[dict]] = None
    
    # Face Analysis & Biometrics for Patient and Doctor
    face_shape: Optional[str] = None
    ipd_mm: Optional[float] = None
    eye_shape: Optional[str] = None
    face_width_mm: Optional[float] = None
    face_length_mm: Optional[float] = None
    jaw_width_mm: Optional[float] = None
    skin_tone: Optional[str] = None
    undertone: Optional[str] = None
    head_circumference_cm: Optional[float] = None
    face_sketch_image: Optional[str] = None
    face_analysis_summary: Optional[str] = None
    doctor_access_url: Optional[str] = None
    doctor_id: Optional[int] = None
    doctor_name: Optional[str] = None
    doctor_notes: Optional[str] = None
    customer_id: Optional[int] = None
    shop_id: Optional[int] = None
    shop_name: Optional[str] = None
    prescription_data: Optional[dict] = None
    status_history: Optional[List[dict]] = None

def unpack_selected_frames(raw_json: Optional[str]) -> List[dict]:
    import json
    if not raw_json:
        return []
    try:
        data = json.loads(raw_json)
        if isinstance(data, list):
            res = []
            for item in data:
                if isinstance(item, dict):
                    res.append(item)
                elif isinstance(item, (int, str)):
                    res.append({"id": item, "product_id": item})
            return res
        elif isinstance(data, dict):
            return [data]
        return []
    except Exception:
        return []

def normalize_type(raw_type: str) -> str:
    cleaned = raw_type.lower().strip()
    if "meet" in cleaned and "home" not in cleaned and "test" not in cleaned:
        return "meeting"
    return "home_testing"

def get_type_label(norm_type: str) -> str:
    if norm_type == "meeting":
        return "Schedule a Meeting"
    return "Home Testing / Home Visit Appointment"

def save_face_sketch_image(raw_image: Optional[str], appointment_id: str) -> Optional[str]:
    """
    Saves a base64 face sketch/scan image into static uploads for doctor and patient access.
    """
    if not raw_image:
        return None
    if raw_image.startswith("data:image"):
        try:
            upload_dir = os.path.join(os.path.dirname(__file__), "..", "..", "data", "uploads", "face_sketches")
            os.makedirs(upload_dir, exist_ok=True)
            header, b64_str = raw_image.split(";base64,")
            ext = "png" if "png" in header else "jpg"
            filename = f"sketch_{appointment_id}.{ext}"
            filepath = os.path.join(upload_dir, filename)
            with open(filepath, "wb") as f:
                f.write(base64.b64decode(b64_str))
            return f"/uploads/face_sketches/{filename}"
        except Exception as e:
            # If decode fails, retain original string
            return raw_image
    return raw_image

@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def create_appointment(data: AppointmentCreate, db: Session = Depends(get_db)):
    """
    Schedule a new meeting or home testing appointment for EyeReach.
    Automatically ingests patient face analysis biometrics & face sketch,
    persists records for doctor review, validates dates, and returns confirmation.
    """
    norm_type = normalize_type(data.appointment_type)

    # 1. Validate Date (No past dates)
    try:
        appt_date = datetime.date.fromisoformat(data.appointment_date.strip())
        today = datetime.date.today()
        if appt_date < today:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Appointment date cannot be in the past. Selected: {data.appointment_date}, Today: {today.isoformat()}"
            )
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Expected YYYY-MM-DD."
        )

    # 2. Validate Time
    if not data.appointment_time or not data.appointment_time.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment time is required."
        )

    # 3. Validate Conditional Fields
    meeting_mode = data.meeting_mode
    home_address = data.home_address

    if norm_type == "meeting":
        if not meeting_mode or not meeting_mode.strip():
            meeting_mode = "Online"
        home_address = None
    else: # home_testing
        if not home_address or not home_address.strip() or len(home_address.strip()) < 5:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Home address is required for Home Testing appointments (minimum 5 characters)."
            )
        meeting_mode = None

    # 4. Generate Unique Appointment ID: ER-YYYY-XXXXX
    year = appt_date.year
    while True:
        rand_num = random.randint(10000, 99999)
        new_appointment_id = f"ER-{year}-{rand_num}"
        existing = db.query(Appointment).filter(Appointment.appointment_id == new_appointment_id).first()
        if not existing:
            break

    # 5. Process Face Analysis & Sketch Image (if provided)
    stored_sketch_url = None
    fa = data.face_analysis
    if fa and fa.face_sketch_image:
        stored_sketch_url = save_face_sketch_image(fa.face_sketch_image, new_appointment_id)

    # 6. Build Doctor Clinical Summary
    doctor_summary = None
    if fa:
        parts = []
        if fa.face_shape:
            parts.append(f"Face Shape: {fa.face_shape}")
        if fa.ipd_mm:
            parts.append(f"IPD: {fa.ipd_mm} mm")
        if fa.eye_shape:
            parts.append(f"Eye Shape: {fa.eye_shape}")
        if fa.face_width_mm:
            parts.append(f"Face Width: {fa.face_width_mm} mm")
        if fa.face_length_mm:
            parts.append(f"Face Length: {fa.face_length_mm} mm")
        if fa.jaw_width_mm:
            parts.append(f"Jaw Width: {fa.jaw_width_mm} mm")
        if fa.skin_tone:
            parts.append(f"Skin Tone: {fa.skin_tone} ({fa.undertone or 'Neutral'})")
        if fa.head_circumference_cm:
            parts.append(f"Head Circ: {fa.head_circumference_cm} cm")
        if fa.face_analysis_summary:
            parts.append(f"Notes: {fa.face_analysis_summary}")
        doctor_summary = " | ".join(parts) if parts else None

    import json
    selected_frames_str = json.dumps(data.selected_frames) if data.selected_frames else None

    # 7. Resolve Target Shop (explicit shop_id -> selected frames' shop_id -> first Shop)
    target_shop_id = None
    if data.shop_id:
        explicit_shop = db.query(Shop).filter(Shop.id == data.shop_id).first()
        if explicit_shop:
            target_shop_id = explicit_shop.id
    if not target_shop_id and data.selected_frames:
        for fr in data.selected_frames:
            if fr.get("shop_id"):
                explicit_fr_shop = db.query(Shop).filter(Shop.id == int(fr.get("shop_id"))).first()
                if explicit_fr_shop:
                    target_shop_id = explicit_fr_shop.id
                    break
            raw_pid = fr.get("product_id") or fr.get("id")
            if raw_pid is not None:
                p_obj = None
                raw_s = str(raw_pid).strip()
                if raw_s.isdigit():
                    p_obj = db.query(Product).filter(Product.id == int(raw_s)).first()
                if not p_obj:
                    p_obj = db.query(Product).filter(
                        (Product.product_id == raw_s) | (Product.product_id == f"CAT-{raw_s}")
                    ).first()
                if p_obj and p_obj.shop_id:
                    target_shop_id = p_obj.shop_id
                    break
    if not target_shop_id:
        first_shop = db.query(Shop).order_by(Shop.id.asc()).first()
        target_shop_id = first_shop.id if first_shop else 1

    # 7b. Resolve Customer ID cleanly
    clean_mob_digits = re.sub(r"\D", "", data.mobile_number or "")[-10:]
    cust_obj = None
    if data.customer_id:
        cust_obj = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not cust_obj:
        cust_obj = db.query(Customer).filter(
            (Customer.mobile.endswith(clean_mob_digits) if clean_mob_digits else False) |
            (Customer.email == data.email.strip().lower())
        ).first()
    resolved_cust_id = cust_obj.id if cust_obj else None

    # Keep doctor_id unassigned on initial customer booking so Store Owner explicitly accepts & assigns an Optometrist
    assigned_doc = None
    assigned_doc_id = None

    computed_fee = resolve_home_test_fee(data.service_location_zone, data.consultation_fee)
    pay_method = (data.payment_method or "Cash / UPI on Visit").strip()
    is_online_paid = pay_method in ["UPI Online", "Store Direct UPI", "Credit Card", "Debit Card", "Net Banking"]
    pay_status = "Paid" if is_online_paid else "Pending"

    # Persist to Database with Pending status (Requirement 4: must not automatically become Confirmed)
    from ..utils.status_history import append_status_history, unpack_status_history
    new_appt = Appointment(
        appointment_id=new_appointment_id,
        appointment_type=norm_type,
        shop_id=target_shop_id,
        customer_id=resolved_cust_id,
        full_name=data.full_name.strip(),
        mobile_number=data.mobile_number.strip(),
        email=data.email.strip().lower(),
        appointment_date=data.appointment_date.strip(),
        appointment_time=data.appointment_time.strip(),
        meeting_mode=meeting_mode.strip() if meeting_mode else None,
        home_address=home_address.strip() if home_address else None,
        purpose=data.purpose.strip(),
        additional_message=data.additional_message.strip() if data.additional_message else None,
        status="Pending",
        visit_status="Pending Shop Confirmation",
        status_history_json=append_status_history(None, "Appointment Requested", "Pending Shop Confirmation"),
        service_type="vision_test" if not data.selected_frames else "both",
        doctor_id=assigned_doc_id,
        selected_frames_json=selected_frames_str,
        consultation_fee=computed_fee,
        payment_method=pay_method,
        payment_status=pay_status,
        paid_at=datetime.datetime.utcnow() if is_online_paid else None,
        # Face Biometrics
        face_shape=fa.face_shape if fa else None,
        ipd_mm=fa.ipd_mm if fa else None,
        eye_shape=fa.eye_shape if fa else None,
        face_width_mm=fa.face_width_mm if fa else None,
        face_length_mm=fa.face_length_mm if fa else None,
        jaw_width_mm=fa.jaw_width_mm if fa else None,
        skin_tone=fa.skin_tone if fa else None,
        undertone=fa.undertone if fa else None,
        head_circumference_cm=fa.head_circumference_cm if fa else None,
        face_sketch_image=stored_sketch_url,
        face_analysis_summary=doctor_summary
    )

    db.add(new_appt)
    db.commit()
    db.refresh(new_appt)

    doc_name = new_appt.doctor.name if new_appt.doctor else (assigned_doc.name if assigned_doc else "Assigned Optometrist")

    # Sync PaymentReceipt and CustomerNotification so customer clearly sees Appointment Booked & Home Test Fee
    try:
        from .receipts import get_or_create_payment_receipt_for_appointment
        shop_obj = db.query(Shop).filter(Shop.id == target_shop_id).first()
        get_or_create_payment_receipt_for_appointment(db, new_appt, shop_obj)

        clean_mob = re.sub(r"\D", "", new_appt.mobile_number or "")[-10:]
        cust = db.query(Customer).filter(
            (Customer.mobile.endswith(clean_mob) if clean_mob else False) | (Customer.email == new_appt.email)
        ).first()
        if cust:
            notif = CustomerNotification(
                customer_id=cust.id,
                shop_id=target_shop_id,
                title="Appointment Booked",
                message=(
                    f"Home Eye Test Appointment #{new_appt.appointment_id} is booked for {new_appt.appointment_date} at {new_appt.appointment_time}. "
                    f"Assigned Optometrist: {doc_name}. Home Test Fee: ₹{int(computed_fee)} ({pay_status} - {pay_method}); Trial Frames: ₹0."
                ),
                notification_type="appointment",
                reference_id=new_appt.appointment_id
            )
            db.add(notif)
            db.commit()
    except Exception:
        pass

    return AppointmentResponse(
        id=new_appt.id,
        appointment_id=new_appt.appointment_id,
        appointment_type=new_appt.appointment_type,
        appointment_type_label=get_type_label(new_appt.appointment_type),
        full_name=new_appt.full_name,
        mobile_number=new_appt.mobile_number,
        email=new_appt.email,
        appointment_date=new_appt.appointment_date,
        appointment_time=new_appt.appointment_time,
        meeting_mode=new_appt.meeting_mode,
        home_address=new_appt.home_address,
        purpose=new_appt.purpose,
        additional_message=new_appt.additional_message,
        status=new_appt.status,
        visit_status=new_appt.visit_status or new_appt.status,
        created_at=new_appt.created_at.strftime("%Y-%m-%d %H:%M:%S") if new_appt.created_at else "",
        consultation_fee=float(new_appt.consultation_fee if new_appt.consultation_fee is not None else 299.0),
        payment_method=new_appt.payment_method,
        payment_status=new_appt.payment_status,
        service_location_zone=data.service_location_zone,
        selected_frames=unpack_selected_frames(new_appt.selected_frames_json),
        face_shape=new_appt.face_shape,
        ipd_mm=new_appt.ipd_mm,
        eye_shape=new_appt.eye_shape,
        face_width_mm=new_appt.face_width_mm,
        face_length_mm=new_appt.face_length_mm,
        jaw_width_mm=new_appt.jaw_width_mm,
        skin_tone=new_appt.skin_tone,
        undertone=new_appt.undertone,
        head_circumference_cm=new_appt.head_circumference_cm,
        face_sketch_image=new_appt.face_sketch_image,
        face_analysis_summary=new_appt.face_analysis_summary,
        doctor_access_url=f"/api/appointments/{new_appt.appointment_id}/doctor-review",
        doctor_id=new_appt.doctor_id,
        doctor_name=doc_name,
        doctor_notes=new_appt.doctor_notes,
        customer_id=new_appt.customer_id,
        shop_id=new_appt.shop_id,
        shop_name=new_appt.shop.shop_name if new_appt.shop else None,
        status_history=unpack_status_history(new_appt.status_history_json, new_appt.visit_status, new_appt.created_at)
    )

@router.get("", response_model=List[AppointmentResponse])
def list_appointments(
    appointment_type: Optional[str] = None,
    mobile_number: Optional[str] = None,
    email: Optional[str] = None,
    customer_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    """
    List scheduled EyeReach appointments with patient biometrics and face sketches.
    Matches cleanly by customer_id, mobile_number, or email.
    """
    from sqlalchemy import or_, and_
    query = db.query(Appointment)
    if appointment_type:
        query = query.filter(Appointment.appointment_type == normalize_type(appointment_type))
    if customer_id is not None:
        # Strict account scoping: match this authenticated customer_id, or legacy null-customer_id rows for same mobile/email
        legacy_filters = []
        if mobile_number:
            clean_m = re.sub(r"\D", "", mobile_number)
            if len(clean_m) >= 10:
                legacy_filters.append(Appointment.mobile_number.ilike(f"%{clean_m[-10:]}%"))
        if email:
            legacy_filters.append(Appointment.email.ilike(email.strip()))
        if legacy_filters:
            query = query.filter(or_(Appointment.customer_id == customer_id, and_(Appointment.customer_id == None, or_(*legacy_filters))))
        else:
            query = query.filter(Appointment.customer_id == customer_id)
    else:
        ident_filters = []
        if mobile_number:
            clean_m = re.sub(r"\D", "", mobile_number)
            if len(clean_m) >= 10:
                ident_filters.append(Appointment.mobile_number.ilike(f"%{clean_m[-10:]}%"))
        if email:
            ident_filters.append(Appointment.email.ilike(email.strip()))
        if ident_filters:
            query = query.filter(or_(*ident_filters))
    
    records = query.order_by(Appointment.id.desc()).all()
    
    import json as _json
    def _unpack_rx(raw_rx):
        if not raw_rx:
            return None
        try:
            return _json.loads(raw_rx)
        except Exception:
            return None

    from ..utils.status_history import unpack_status_history
    return [
        AppointmentResponse(
            id=r.id,
            appointment_id=r.appointment_id,
            appointment_type=r.appointment_type,
            appointment_type_label=get_type_label(r.appointment_type),
            full_name=r.full_name,
            mobile_number=r.mobile_number,
            email=r.email,
            appointment_date=r.appointment_date,
            appointment_time=r.appointment_time,
            meeting_mode=r.meeting_mode,
            home_address=r.home_address,
            purpose=r.purpose,
            additional_message=r.additional_message,
            status=r.status,
            visit_status=r.visit_status or r.status,
            created_at=r.created_at.strftime("%Y-%m-%d %H:%M:%S") if r.created_at else "",
            consultation_fee=float(r.consultation_fee if r.consultation_fee is not None else 250.0),
            payment_method=r.payment_method,
            payment_status=r.payment_status,
            selected_frames=unpack_selected_frames(r.selected_frames_json),
            face_shape=r.face_shape,
            ipd_mm=r.ipd_mm,
            eye_shape=r.eye_shape,
            face_width_mm=r.face_width_mm,
            face_length_mm=r.face_length_mm,
            jaw_width_mm=r.jaw_width_mm,
            skin_tone=r.skin_tone,
            undertone=r.undertone,
            head_circumference_cm=r.head_circumference_cm,
            face_sketch_image=r.face_sketch_image,
            face_analysis_summary=r.face_analysis_summary,
            doctor_access_url=f"/api/appointments/{r.appointment_id}/doctor-review",
            doctor_id=r.doctor_id,
            doctor_name=r.doctor.name if r.doctor else None,
            doctor_notes=r.doctor_notes,
            customer_id=r.customer_id,
            shop_id=r.shop_id,
            shop_name=r.shop.shop_name if r.shop else None,
            prescription_data=_unpack_rx(r.prescription_data_json),
            status_history=unpack_status_history(r.status_history_json, r.visit_status or r.status, r.created_at)
        )
        for r in records
    ]

@router.get("/{appointment_id}", response_model=AppointmentResponse)
def get_appointment_by_id(appointment_id: str, db: Session = Depends(get_db)):
    """
    Lookup a scheduled appointment by its unique reference number.
    """
    appt = db.query(Appointment).filter(
        (Appointment.appointment_id == appointment_id.strip()) |
        (Appointment.id == (int(appointment_id) if appointment_id.isdigit() else -1))
    ).first()
    if not appt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Appointment '{appointment_id}' not found."
        )

    import json as _json
    rx_parsed = None
    if appt.prescription_data_json:
        try:
            rx_parsed = _json.loads(appt.prescription_data_json)
        except Exception:
            rx_parsed = None

    return AppointmentResponse(
        id=appt.id,
        appointment_id=appt.appointment_id,
        appointment_type=appt.appointment_type,
        appointment_type_label=get_type_label(appt.appointment_type),
        full_name=appt.full_name,
        mobile_number=appt.mobile_number,
        email=appt.email,
        appointment_date=appt.appointment_date,
        appointment_time=appt.appointment_time,
        meeting_mode=appt.meeting_mode,
        home_address=appt.home_address,
        purpose=appt.purpose,
        additional_message=appt.additional_message,
        status=appt.status,
        visit_status=appt.visit_status or appt.status,
        created_at=appt.created_at.strftime("%Y-%m-%d %H:%M:%S") if appt.created_at else "",
        consultation_fee=float(appt.consultation_fee if appt.consultation_fee is not None else 250.0),
        payment_method=appt.payment_method,
        payment_status=appt.payment_status,
        selected_frames=unpack_selected_frames(appt.selected_frames_json),
        face_shape=appt.face_shape,
        ipd_mm=appt.ipd_mm,
        eye_shape=appt.eye_shape,
        face_width_mm=appt.face_width_mm,
        face_length_mm=appt.face_length_mm,
        jaw_width_mm=appt.jaw_width_mm,
        skin_tone=appt.skin_tone,
        undertone=appt.undertone,
        head_circumference_cm=appt.head_circumference_cm,
        face_sketch_image=appt.face_sketch_image,
        face_analysis_summary=appt.face_analysis_summary,
        doctor_access_url=f"/api/appointments/{appt.appointment_id}/doctor-review",
        doctor_id=appt.doctor_id,
        doctor_name=appt.doctor.name if appt.doctor else None,
        doctor_notes=appt.doctor_notes,
        customer_id=appt.customer_id,
        shop_id=appt.shop_id,
        shop_name=appt.shop.shop_name if appt.shop else None,
        prescription_data=rx_parsed,
        status_history=unpack_status_history(appt.status_history_json, appt.visit_status or appt.status, appt.created_at)
    )

@router.get("/{appointment_id}/doctor-review")
def get_doctor_review_card(appointment_id: str, db: Session = Depends(get_db)):
    """
    Doctor-facing Clinical Consultation Record.
    Provides the doctor/optometrist with all patient biometrics, facial measurements,
    the generated face sketch, and service requests prior to the appointment.
    """
    appt = db.query(Appointment).filter(Appointment.appointment_id == appointment_id.strip()).first()
    if not appt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Appointment '{appointment_id}' not found."
        )

    return {
        "status": "success",
        "appointment_id": appt.appointment_id,
        "patient": {
            "name": appt.full_name,
            "mobile": appt.mobile_number,
            "email": appt.email,
            "address": appt.home_address,
            "mode": appt.meeting_mode or "Doorstep Home Testing"
        },
        "schedule": {
            "date": appt.appointment_date,
            "time": appt.appointment_time,
            "service_type": appt.purpose,
            "notes": appt.additional_message
        },
        "facial_biometrics": {
            "face_shape": appt.face_shape,
            "ipd_mm": appt.ipd_mm,
            "eye_shape": appt.eye_shape,
            "face_width_mm": appt.face_width_mm,
            "face_length_mm": appt.face_length_mm,
            "jaw_width_mm": appt.jaw_width_mm,
            "skin_tone": appt.skin_tone,
            "undertone": appt.undertone,
            "head_circumference_cm": appt.head_circumference_cm,
            "clinical_summary": appt.face_analysis_summary
        },
        "face_sketch": {
            "image_url": appt.face_sketch_image,
            "status": "Available" if appt.face_sketch_image else "Not captured during this session"
        },
        "selected_frames": unpack_selected_frames(appt.selected_frames_json),
        "attending_doctor_instructions": "Review patient IPD and facial contour to prepare diagnostic lenses and tailored frame trial cases before visiting."
    }
