import os
import io
import re
import json
import random
import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Response
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import desc

try:
    from ..db.database import get_db
    from ..db.models import (
        Shop, Customer, Appointment, Order, Doctor,
        AppointmentReceipt, PaymentReceipt, CustomerNotification
    )
    from .customer_portal import get_current_customer
    from .shop_auth import get_current_shop
    from ..services.receipt_pdf_service import (
        generate_appointment_receipt_pdf,
        generate_payment_receipt_pdf
    )
except (ImportError, ValueError):
    from app.db.database import get_db
    from app.db.models import (
        Shop, Customer, Appointment, Order, Doctor,
        AppointmentReceipt, PaymentReceipt, CustomerNotification
    )
    from app.routers.customer_portal import get_current_customer
    from app.routers.shop_auth import get_current_shop
    from app.services.receipt_pdf_service import (
        generate_appointment_receipt_pdf,
        generate_payment_receipt_pdf
    )

router = APIRouter()

def resolve_customer_for_receipts(
    current_customer: Optional[Customer],
    customer_phone: Optional[str] = None,
    db: Optional[Session] = None
) -> Optional[Customer]:
    """Strictly resolve customer using authenticated session token only."""
    if current_customer:
        return current_customer
    return None

# ----------------- PYDANTIC REQUEST MODELS -----------------

class ConfirmCashPaymentRequest(BaseModel):
    amount: Optional[float] = None
    transaction_id: Optional[str] = None
    notes: Optional[str] = None
    collector_name: Optional[str] = None

class GenerateInvoiceRequest(BaseModel):
    discount_amount: Optional[float] = 0.0
    tax_rate: Optional[float] = 12.0
    notes: Optional[str] = None

def compute_invoice_breakdown(total_amount: float, quantity: int = 1, tax_rate: float = 12.0, discount_amount: float = 0.0) -> dict:
    qty = max(1, int(quantity or 1))
    disc = max(0.0, float(discount_amount or 0.0))
    net_total = round(max(0.0, float(total_amount or 0.0)), 2)
    gross = round(net_total + disc, 2)
    subtotal = round(gross / (1.0 + (float(tax_rate or 0.0) / 100.0)), 2) if tax_rate else gross
    tax_amt = round(gross - subtotal, 2)
    u_price = round(net_total / qty, 2)
    return {
        "unit_price": u_price,
        "quantity": qty,
        "subtotal": subtotal,
        "tax_rate": float(tax_rate or 0.0),
        "tax_amount": tax_amt,
        "discount_amount": disc,
        "amount": net_total
    }

class MarkPaymentFailedRequest(BaseModel):
    reason: Optional[str] = "Customer declined or payment transaction failed"

# ----------------- RECEIPT SYNC HELPERS -----------------

def generate_unique_receipt_number(db: Session, prefix: str) -> str:
    """Generate a unique receipt number, preventing SQLite UNIQUE constraint collisions."""
    today_str = datetime.datetime.utcnow().strftime("%Y%m%d")
    for _ in range(100):
        rand_suffix = random.randint(10000, 99999)
        candidate = f"{prefix}-{today_str}-{rand_suffix}"
        if prefix.startswith("ACR"):
            exists = db.query(AppointmentReceipt).filter(AppointmentReceipt.receipt_number == candidate).first()
        else:
            exists = db.query(PaymentReceipt).filter(PaymentReceipt.receipt_number == candidate).first()
        if not exists:
            return candidate
    ms = int(datetime.datetime.utcnow().timestamp() * 1000) % 1000000
    return f"{prefix}-{today_str}-{ms:06d}"

def get_or_create_appointment_receipt(
    db: Session,
    appt: Appointment,
    shop: Optional[Shop] = None,
    status_override: Optional[str] = None
) -> AppointmentReceipt:
    """
    Idempotently find or create an Appointment Confirmation Receipt.
    Prevents duplicate receipts upon multiple approval or status callback triggers.
    """
    receipt = db.query(AppointmentReceipt).filter(
        (AppointmentReceipt.appointment_id == appt.id) |
        (AppointmentReceipt.appointment_code == appt.appointment_id)
    ).first()

    # Determine shop
    if not shop:
        if appt.shop:
            shop = appt.shop
        elif appt.shop_id:
            shop = db.query(Shop).filter(Shop.id == appt.shop_id).first()
        if not shop:
            shop = db.query(Shop).first()

    # Determine assigned doctor / optometrist
    doc_name = "Licensed Optometrist (Designated by Store)"
    if appt.doctor:
        doc_name = f"{appt.doctor.name} ({appt.doctor.specialization or 'Optometrist'})"
    elif appt.doctor_id:
        doc = db.query(Doctor).filter(Doctor.id == appt.doctor_id).first()
        if doc:
            doc_name = f"{doc.name} ({doc.specialization or 'Optometrist'})"

    # Determine customer
    cust_id = None
    clean_mob = appt.mobile_number[-10:] if appt.mobile_number else ""
    cust = db.query(Customer).filter(
        (Customer.mobile.endswith(clean_mob)) | (Customer.email == appt.email)
    ).first()
    if cust:
        cust_id = cust.id

    # Friendly service type
    st = (appt.service_type or "both").lower()
    if st == "frame_trial":
        service_label = "Frame Trial at Home (Up to 10 Frames)"
    elif st == "vision_test":
        service_label = "Home Vision Test & Clinical Refraction"
    else:
        service_label = "Doorstep Home Vision Test & Frame Trial"

    effective_status = status_override or appt.status or "Confirmed"

    if not receipt:
        rec_num = generate_unique_receipt_number(db, "ACR")

        receipt = AppointmentReceipt(
            receipt_number=rec_num,
            appointment_id=appt.id,
            appointment_code=appt.appointment_id,
            customer_id=cust_id,
            shop_id=shop.id if shop else 1,
            doctor_id=appt.doctor_id,
            customer_name=appt.full_name,
            customer_phone=appt.mobile_number,
            customer_email=appt.email,
            shop_name=shop.shop_name if shop else "EyeReach Partner Store",
            shop_phone=shop.mobile_number if shop else None,
            shop_email=shop.email if shop else None,
            shop_address=shop.shop_address if shop else "Optical Clinic",
            optometrist_name=doc_name,
            appointment_date=appt.appointment_date,
            appointment_time=appt.appointment_time,
            service_type=service_label,
            appointment_location=appt.home_address or "Residential Address",
            confirmation_date=datetime.datetime.utcnow(),
            appointment_status=effective_status,
            version=1,
            reschedule_history=None
        )
        db.add(receipt)
        db.commit()
        db.refresh(receipt)
    else:
        # Update existing receipt fields without altering unique receipt number
        receipt.appointment_status = effective_status
        receipt.appointment_date = appt.appointment_date
        receipt.appointment_time = appt.appointment_time
        receipt.optometrist_name = doc_name
        if shop:
            receipt.shop_id = shop.id
            receipt.shop_name = shop.shop_name
            receipt.shop_phone = shop.mobile_number
            receipt.shop_address = shop.shop_address
        if appt.home_address:
            receipt.appointment_location = appt.home_address
        receipt.updated_at = datetime.datetime.utcnow()
        db.commit()
        db.refresh(receipt)

    return receipt


def update_appointment_receipt_on_reschedule(
    db: Session,
    appt: Appointment,
    old_date: str,
    old_time: str,
    reason: Optional[str]
) -> AppointmentReceipt:
    """
    Update confirmation receipt when customer or shop reschedules the appointment,
    retaining original appointment history and bumping document version.
    """
    receipt = get_or_create_appointment_receipt(db, appt, status_override="Rescheduled")
    receipt.version = (receipt.version or 1) + 1
    new_entry = f"Rescheduled (v{receipt.version}): Previously {old_date} {old_time} (Reason: {reason or 'Rescheduled by user'})"
    history = (receipt.reschedule_history or "").strip()
    if history:
        receipt.reschedule_history = f"{history} | {new_entry}"
    else:
        receipt.reschedule_history = new_entry

    receipt.appointment_date = appt.appointment_date
    receipt.appointment_time = appt.appointment_time
    receipt.appointment_status = "Rescheduled"
    receipt.confirmation_date = datetime.datetime.utcnow()
    receipt.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(receipt)
    return receipt


def get_or_create_payment_receipt_for_order(
    db: Session,
    order: Order,
    shop: Optional[Shop] = None
) -> PaymentReceipt:
    """
    Idempotently find or create a Payment Receipt for an Order.
    """
    receipt = db.query(PaymentReceipt).filter(
        (PaymentReceipt.order_id == order.id) |
        (PaymentReceipt.order_number == order.order_number)
    ).first()

    if not shop:
        shop = order.shop or db.query(Shop).filter(Shop.id == order.shop_id).first()

    if not receipt:
        rec_num = generate_unique_receipt_number(db, "PR-ORD")

        desc = f"{order.product_name} (Code: {order.product_code}, Qty: {order.quantity})"
        if order.has_prescription:
            desc += " + Custom Prescription Optical Lenses"

        is_paid = (order.payment_status or "").upper() == "PAID"
        inv_num = generate_unique_receipt_number(db, "INV")
        inv_bd = compute_invoice_breakdown(float(order.total_amount or 0.0), int(order.quantity or 1))

        receipt = PaymentReceipt(
            receipt_number=rec_num,
            invoice_number=inv_num,
            receipt_type="Order",
            order_id=order.id,
            order_number=order.order_number,
            customer_id=order.customer_id,
            shop_id=order.shop_id,
            customer_name=order.customer_name,
            customer_phone=order.customer_phone,
            customer_email=order.customer_email,
            shop_name=shop.shop_name if shop else "EyeReach Partner Store",
            shop_phone=shop.mobile_number if shop else None,
            shop_email=shop.email if shop else None,
            shop_address=shop.shop_address if shop else "Optical Store",
            description=desc,
            unit_price=float(order.unit_price or inv_bd["unit_price"]),
            quantity=inv_bd["quantity"],
            subtotal=inv_bd["subtotal"],
            tax_rate=inv_bd["tax_rate"],
            tax_amount=inv_bd["tax_amount"],
            discount_amount=inv_bd["discount_amount"],
            amount=inv_bd["amount"],
            currency="₹",
            payment_method=order.payment_method or "Cash on Delivery",
            transaction_id=order.transaction_id,
            payment_status=order.payment_status or "Pending",
            paid_at=order.paid_at if is_paid else None,
            notes=order.notes
        )
        try:
            db.add(receipt)
            db.commit()
            db.refresh(receipt)
        except Exception:
            db.rollback()
            receipt = db.query(PaymentReceipt).filter(
                (PaymentReceipt.order_id == order.id) |
                (PaymentReceipt.order_number == order.order_number)
            ).first()
    else:
        # Keep synced with order state
        inv_bd = compute_invoice_breakdown(float(order.total_amount or 0.0), int(order.quantity or 1), receipt.tax_rate or 12.0, receipt.discount_amount or 0.0)
        if not receipt.invoice_number:
            receipt.invoice_number = generate_unique_receipt_number(db, "INV")
        receipt.unit_price = float(order.unit_price or inv_bd["unit_price"])
        receipt.quantity = inv_bd["quantity"]
        if receipt.subtotal is None:
            receipt.subtotal = inv_bd["subtotal"]
            receipt.tax_rate = inv_bd["tax_rate"]
            receipt.tax_amount = inv_bd["tax_amount"]
        receipt.amount = float(order.total_amount or 0.0)
        receipt.payment_status = order.payment_status or receipt.payment_status
        receipt.payment_method = order.payment_method or receipt.payment_method
        receipt.transaction_id = order.transaction_id or receipt.transaction_id
        if (order.payment_status or "").upper() == "PAID" and not receipt.paid_at:
            receipt.paid_at = order.paid_at or datetime.datetime.utcnow()
        db.commit()
        db.refresh(receipt)

    return receipt


def get_or_create_payment_receipt_for_appointment(
    db: Session,
    appt: Appointment,
    shop: Optional[Shop] = None
) -> PaymentReceipt:
    """
    Idempotently find or create a Payment Receipt for an Appointment.
    """
    receipt = db.query(PaymentReceipt).filter(
        (PaymentReceipt.appointment_id == appt.id) |
        (PaymentReceipt.appointment_code == appt.appointment_id)
    ).first()

    if not shop:
        shop = appt.shop or (db.query(Shop).filter(Shop.id == appt.shop_id).first() if appt.shop_id else None)
        if not shop:
            shop = db.query(Shop).first()

    clean_mob = appt.mobile_number[-10:] if appt.mobile_number else ""
    cust = db.query(Customer).filter(
        (Customer.mobile.endswith(clean_mob)) | (Customer.email == appt.email)
    ).first()

    fee = float(getattr(appt, 'consultation_fee', 250.0) or 250.0)
    st = (appt.service_type or "both").lower()
    if st == "frame_trial":
        desc = "Doorstep Spectacle Frame Trial Service Fee"
    elif st == "vision_test":
        desc = "Doorstep Clinical Refraction & Vision Examination Consultation Fee"
    else:
        desc = "Doorstep Home Vision Examination & Spectacle Frame Trial Consultation Fee"

    is_paid = (getattr(appt, 'payment_status', 'Pending') or '').upper() == 'PAID'
    inv_bd = compute_invoice_breakdown(fee, 1)

    if not receipt:
        rec_num = generate_unique_receipt_number(db, "PR-APT")
        inv_num = generate_unique_receipt_number(db, "INV")

        receipt = PaymentReceipt(
            receipt_number=rec_num,
            invoice_number=inv_num,
            receipt_type="Appointment",
            appointment_id=appt.id,
            appointment_code=appt.appointment_id,
            customer_id=cust.id if cust else None,
            shop_id=shop.id if shop else 1,
            customer_name=appt.full_name,
            customer_phone=appt.mobile_number,
            customer_email=appt.email,
            shop_name=shop.shop_name if shop else "EyeReach Partner Store",
            shop_phone=shop.mobile_number if shop else None,
            shop_email=shop.email if shop else None,
            shop_address=shop.shop_address if shop else "Optical Clinic",
            description=desc,
            unit_price=fee,
            quantity=1,
            subtotal=inv_bd["subtotal"],
            tax_rate=inv_bd["tax_rate"],
            tax_amount=inv_bd["tax_amount"],
            discount_amount=0.0,
            amount=fee,
            currency="₹",
            payment_method=getattr(appt, 'payment_method', 'Cash on Visit') or 'Cash on Visit',
            transaction_id=getattr(appt, 'transaction_id', None),
            payment_status=getattr(appt, 'payment_status', 'Pending') or 'Pending',
            paid_at=getattr(appt, 'paid_at', None),
            notes="Doorstep optical visit fee collected at home exam"
        )
        try:
            db.add(receipt)
            db.commit()
            db.refresh(receipt)
        except Exception:
            db.rollback()
            receipt = db.query(PaymentReceipt).filter(
                (PaymentReceipt.appointment_id == appt.id) |
                (PaymentReceipt.appointment_code == appt.appointment_id)
            ).first()
    else:
        if not receipt.invoice_number:
            receipt.invoice_number = generate_unique_receipt_number(db, "INV")
        receipt.unit_price = fee
        receipt.quantity = 1
        receipt.subtotal = inv_bd["subtotal"]
        receipt.tax_rate = inv_bd["tax_rate"]
        receipt.tax_amount = inv_bd["tax_amount"]
        receipt.amount = fee
        receipt.payment_status = getattr(appt, 'payment_status', receipt.payment_status)
        receipt.payment_method = getattr(appt, 'payment_method', receipt.payment_method)
        receipt.transaction_id = getattr(appt, 'transaction_id', receipt.transaction_id)
        if (getattr(appt, 'payment_status', '') or '').upper() == 'PAID' and not receipt.paid_at:
            receipt.paid_at = getattr(appt, 'paid_at', None) or datetime.datetime.utcnow()
        db.commit()
        db.refresh(receipt)

    return receipt


# =======================================================================
# PART 3: CUSTOMER DASHBOARD RECEIPT ENDPOINTS
# =======================================================================

@router.get("/customer/receipts/appointments")
def list_customer_appointment_receipts(
    current_customer: Optional[Customer] = Depends(get_current_customer),
    customer_phone: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    List Appointment Confirmation Receipts for the authenticated customer only.
    Strict customer isolation enforced.
    """
    cust = resolve_customer_for_receipts(current_customer, customer_phone, db)
    if not cust:
        raise HTTPException(status_code=401, detail="Customer authentication required to view receipts.")

    clean_mob = cust.mobile[-10:] if cust.mobile else ""

    # Backfill receipts for any confirmed appointments that might not have one yet
    confirmed_appts = db.query(Appointment).filter(
        (Appointment.mobile_number.endswith(clean_mob)) | (Appointment.email == cust.email),
        Appointment.status.in_(["Confirmed", "Rescheduled", "Completed", "In Progress"])
    ).all()

    for appt in confirmed_appts:
        get_or_create_appointment_receipt(db, appt)

    receipts = db.query(AppointmentReceipt).filter(
        (AppointmentReceipt.customer_id == cust.id) |
        (AppointmentReceipt.customer_phone.endswith(clean_mob)) |
        (AppointmentReceipt.customer_email == cust.email)
    ).order_by(desc(AppointmentReceipt.created_at)).all()

    return receipts


@router.get("/customer/receipts/payments")
def list_customer_payment_receipts(
    current_customer: Optional[Customer] = Depends(get_current_customer),
    customer_phone: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    List Payment Receipts for the authenticated customer only.
    Strict customer isolation enforced.
    """
    cust = resolve_customer_for_receipts(current_customer, customer_phone, db)
    if not cust:
        raise HTTPException(status_code=401, detail="Customer authentication required to view receipts.")

    clean_mob = cust.mobile[-10:] if cust.mobile else ""

    # Sync receipts for customer orders
    orders = db.query(Order).filter(
        (Order.customer_id == cust.id) | (Order.customer_phone.endswith(clean_mob))
    ).all()
    for o in orders:
        get_or_create_payment_receipt_for_order(db, o)

    # Sync receipts for customer appointments
    appts = db.query(Appointment).filter(
        (Appointment.mobile_number.endswith(clean_mob)) | (Appointment.email == cust.email)
    ).all()
    for a in appts:
        get_or_create_payment_receipt_for_appointment(db, a)

    receipts = db.query(PaymentReceipt).filter(
        (PaymentReceipt.customer_id == cust.id) |
        (PaymentReceipt.customer_phone.endswith(clean_mob)) |
        (PaymentReceipt.customer_email == cust.email)
    ).order_by(desc(PaymentReceipt.created_at)).all()

    return receipts


@router.get("/customer/receipts/appointments/{id}")
def get_customer_appointment_receipt(
    id: int,
    current_customer: Optional[Customer] = Depends(get_current_customer),
    customer_phone: Optional[str] = None,
    db: Session = Depends(get_db)
):
    cust = resolve_customer_for_receipts(current_customer, customer_phone, db)
    if not cust:
        raise HTTPException(status_code=401, detail="Customer authentication required.")

    clean_mob = cust.mobile[-10:] if cust.mobile else ""
    receipt = db.query(AppointmentReceipt).filter(AppointmentReceipt.id == id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Appointment confirmation receipt not found.")

    # Security check: verify customer ownership
    is_owned = (
        receipt.customer_id == cust.id or
        (clean_mob and (receipt.customer_phone or "").endswith(clean_mob)) or
        (cust.email and receipt.customer_email == cust.email)
    )
    if not is_owned:
        raise HTTPException(status_code=403, detail="Access denied: You do not own this appointment receipt.")

    return receipt


@router.get("/customer/receipts/payments/{id}")
def get_customer_payment_receipt(
    id: int,
    current_customer: Optional[Customer] = Depends(get_current_customer),
    customer_phone: Optional[str] = None,
    db: Session = Depends(get_db)
):
    cust = resolve_customer_for_receipts(current_customer, customer_phone, db)
    if not cust:
        raise HTTPException(status_code=401, detail="Customer authentication required.")

    clean_mob = cust.mobile[-10:] if cust.mobile else ""
    receipt = db.query(PaymentReceipt).filter(PaymentReceipt.id == id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Payment receipt not found.")

    # Security check: verify customer ownership
    is_owned = (
        receipt.customer_id == cust.id or
        (clean_mob and (receipt.customer_phone or "").endswith(clean_mob)) or
        (cust.email and receipt.customer_email == cust.email)
    )
    if not is_owned:
        raise HTTPException(status_code=403, detail="Access denied: You do not own this payment receipt.")

    return receipt


@router.get("/customer/receipts/appointments/{id}/download")
def download_customer_appointment_receipt_pdf(
    id: int,
    current_customer: Optional[Customer] = Depends(get_current_customer),
    customer_phone: Optional[str] = None,
    db: Session = Depends(get_db)
):
    cust = resolve_customer_for_receipts(current_customer, customer_phone, db)
    if not cust:
        raise HTTPException(status_code=401, detail="Customer authentication required.")

    clean_mob = cust.mobile[-10:] if cust.mobile else ""
    receipt = db.query(AppointmentReceipt).filter(AppointmentReceipt.id == id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Appointment receipt not found.")

    # Security verification
    is_owned = (
        receipt.customer_id == cust.id or
        (clean_mob and (receipt.customer_phone or "").endswith(clean_mob)) or
        (cust.email and receipt.customer_email == cust.email)
    )
    if not is_owned:
        raise HTTPException(status_code=403, detail="Access denied: You do not own this appointment receipt.")

    pdf_bytes = generate_appointment_receipt_pdf(receipt)
    filename = f"EyeReach_Appointment_Confirmation_{receipt.receipt_number}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/customer/receipts/payments/{id}/download")
def download_customer_payment_receipt_pdf(
    id: int,
    current_customer: Optional[Customer] = Depends(get_current_customer),
    customer_phone: Optional[str] = None,
    db: Session = Depends(get_db)
):
    cust = resolve_customer_for_receipts(current_customer, customer_phone, db)
    if not cust:
        raise HTTPException(status_code=401, detail="Customer authentication required.")

    clean_mob = cust.mobile[-10:] if cust.mobile else ""
    receipt = db.query(PaymentReceipt).filter(PaymentReceipt.id == id).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Payment receipt not found.")

    # Security verification
    is_owned = (
        receipt.customer_id == cust.id or
        (clean_mob and (receipt.customer_phone or "").endswith(clean_mob)) or
        (cust.email and receipt.customer_email == cust.email)
    )
    if not is_owned:
        raise HTTPException(status_code=403, detail="Access denied: You do not own this payment receipt.")

    pdf_bytes = generate_payment_receipt_pdf(receipt)
    filename = f"EyeReach_Payment_Receipt_{receipt.receipt_number}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


# =======================================================================
# PART 4: SHOP OWNER RECEIPT & CASH CONFIRMATION ENDPOINTS
# =======================================================================

@router.get("/shop/receipts/appointments")
def list_shop_appointment_receipts(
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    List Appointment Confirmation Receipts for the current shop only.
    Never exposes another shop's receipts.
    """
    # Backfill receipts for any confirmed appointments of this shop
    confirmed_appts = db.query(Appointment).filter(
        Appointment.shop_id == current_shop.id,
        Appointment.status.in_(["Confirmed", "Rescheduled", "Completed", "In Progress"])
    ).all()
    for a in confirmed_appts:
        get_or_create_appointment_receipt(db, a, shop=current_shop)

    receipts = db.query(AppointmentReceipt).filter(
        AppointmentReceipt.shop_id == current_shop.id
    ).order_by(desc(AppointmentReceipt.created_at)).all()

    return receipts


@router.get("/shop/receipts/payments")
def list_shop_payment_receipts(
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    List Payment Receipts for the current shop only.
    Never exposes another shop's receipts.
    """
    # Sync order receipts for this shop
    orders = db.query(Order).filter(Order.shop_id == current_shop.id).all()
    for o in orders:
        get_or_create_payment_receipt_for_order(db, o, shop=current_shop)

    # Sync appointment receipts for this shop
    appts = db.query(Appointment).filter(Appointment.shop_id == current_shop.id).all()
    for a in appts:
        get_or_create_payment_receipt_for_appointment(db, a, shop=current_shop)

    receipts = db.query(PaymentReceipt).filter(
        PaymentReceipt.shop_id == current_shop.id
    ).order_by(desc(PaymentReceipt.created_at)).all()

    return receipts


@router.get("/shop/receipts/appointments/{id}/download")
def download_shop_appointment_receipt_pdf(
    id: int,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    receipt = db.query(AppointmentReceipt).filter(
        AppointmentReceipt.id == id,
        AppointmentReceipt.shop_id == current_shop.id
    ).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Appointment receipt not found in your shop records.")

    pdf_bytes = generate_appointment_receipt_pdf(receipt)
    filename = f"Store_Appointment_Confirmation_{receipt.receipt_number}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/shop/receipts/payments/{id}/download")
def download_shop_payment_receipt_pdf(
    id: int,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    receipt = db.query(PaymentReceipt).filter(
        PaymentReceipt.id == id,
        PaymentReceipt.shop_id == current_shop.id
    ).first()
    if not receipt:
        raise HTTPException(status_code=404, detail="Payment receipt not found in your shop records.")

    pdf_bytes = generate_payment_receipt_pdf(receipt)
    filename = f"Store_Payment_Receipt_{receipt.receipt_number}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.post("/shop/receipts/orders/{order_id}/generate-invoice")
def generate_order_invoice(
    order_id: int,
    req: GenerateInvoiceRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """Explicitly generate or update an itemized store invoice for an Order, keeping totals strictly consistent."""
    order = db.query(Order).filter(Order.id == order_id, Order.shop_id == current_shop.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found in your shop.")

    receipt = get_or_create_payment_receipt_for_order(db, order, shop=current_shop)
    disc = max(0.0, float(req.discount_amount or 0.0))
    tax_r = max(0.0, float(req.tax_rate if req.tax_rate is not None else 12.0))
    net_amt = round(max(0.0, float(order.unit_price or 0.0) * int(order.quantity or 1) - disc), 2)
    inv_bd = compute_invoice_breakdown(net_amt, int(order.quantity or 1), tax_r, disc)

    if not receipt.invoice_number:
        receipt.invoice_number = generate_unique_receipt_number(db, "INV")
    receipt.unit_price = float(order.unit_price or inv_bd["unit_price"])
    receipt.quantity = inv_bd["quantity"]
    receipt.subtotal = inv_bd["subtotal"]
    receipt.tax_rate = inv_bd["tax_rate"]
    receipt.tax_amount = inv_bd["tax_amount"]
    receipt.discount_amount = inv_bd["discount_amount"]
    receipt.amount = net_amt
    order.total_amount = net_amt
    if req.notes:
        receipt.notes = req.notes
    db.commit()
    db.refresh(receipt)
    return {
        "status": "success",
        "message": f"Invoice {receipt.invoice_number} generated for Order #{order.order_number}.",
        "receipt": {
            "id": receipt.id,
            "invoice_number": receipt.invoice_number,
            "receipt_number": receipt.receipt_number,
            "order_number": receipt.order_number,
            "unit_price": receipt.unit_price,
            "quantity": receipt.quantity,
            "subtotal": receipt.subtotal,
            "tax_rate": receipt.tax_rate,
            "tax_amount": receipt.tax_amount,
            "discount_amount": receipt.discount_amount,
            "amount": receipt.amount,
            "payment_status": receipt.payment_status
        }
    }

@router.post("/shop/receipts/orders/{order_id}/confirm-cash")
def confirm_order_cash_payment(
    order_id: int,
    req: ConfirmCashPaymentRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    Shop Owner confirms physical cash collection or direct payment for an Order.
    Transitions payment status to 'Paid' and issues an official Paid Payment Receipt.
    """
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.shop_id == current_shop.id
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found in your shop.")

    tx_id = req.transaction_id or f"CASH-{order.order_number}"
    now = datetime.datetime.utcnow()

    order.payment_status = "Paid"
    order.payment_method = "Cash on Delivery"
    order.transaction_id = tx_id
    order.paid_at = now

    receipt = get_or_create_payment_receipt_for_order(db, order, shop=current_shop)
    receipt.payment_status = "Paid"
    receipt.paid_at = now
    receipt.transaction_id = tx_id
    receipt.cash_collected_by = req.collector_name or current_shop.owner_name or "Store Manager"
    if req.notes:
        receipt.notes = req.notes
    if req.amount:
        receipt.amount = float(req.amount)

    # Notify customer of verified payment
    if order.customer_id:
        notif = CustomerNotification(
            customer_id=order.customer_id,
            shop_id=current_shop.id,
            title="Payment Received",
            message=f"Cash payment of ₹{receipt.amount:.2f} for Order #{order.order_number} has been confirmed by {current_shop.shop_name}. Payment Receipt: {receipt.receipt_number}.",
            notification_type="order",
            reference_id=order.order_number
        )
        db.add(notif)

    db.commit()
    db.refresh(order)
    db.refresh(receipt)

    return {
        "status": "success",
        "message": f"Cash collection of ₹{receipt.amount:.2f} confirmed for Order #{order.order_number}. Official paid receipt {receipt.receipt_number} generated.",
        "receipt": {
            "id": receipt.id,
            "receipt_number": receipt.receipt_number,
            "amount": receipt.amount,
            "payment_status": receipt.payment_status,
            "paid_at": receipt.paid_at.strftime("%d %b %Y, %I:%M %p") if receipt.paid_at else None,
            "transaction_id": receipt.transaction_id
        }
    }


@router.post("/shop/receipts/appointments/{appt_id}/confirm-cash")
def confirm_appointment_cash_payment(
    appt_id: int,
    req: ConfirmCashPaymentRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    Shop Owner confirms physical cash collection or direct payment for an Appointment visit.
    Transitions payment status to 'Paid' and issues an official Paid Payment Receipt.
    """
    appt_query = db.query(Appointment).filter(Appointment.id == appt_id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found in your shop.")

    tx_id = req.transaction_id or f"CASH-{appt.appointment_id}"
    now = datetime.datetime.utcnow()

    appt.payment_status = "Paid"
    appt.payment_method = "Cash on Visit"
    appt.transaction_id = tx_id
    appt.paid_at = now
    if req.amount:
        appt.consultation_fee = float(req.amount)

    receipt = get_or_create_payment_receipt_for_appointment(db, appt, shop=current_shop)
    receipt.payment_status = "Paid"
    receipt.paid_at = now
    receipt.transaction_id = tx_id
    receipt.cash_collected_by = req.collector_name or current_shop.owner_name or "Visiting Optometrist"
    if req.notes:
        receipt.notes = req.notes
    if req.amount:
        receipt.amount = float(req.amount)

    # Notify customer
    clean_mob = appt.mobile_number[-10:] if appt.mobile_number else ""
    cust = db.query(Customer).filter(
        (Customer.mobile.endswith(clean_mob)) | (Customer.email == appt.email)
    ).first()
    if cust:
        notif = CustomerNotification(
            customer_id=cust.id,
            shop_id=current_shop.id,
            title="Appointment Payment Received",
            message=f"Cash payment of ₹{receipt.amount:.2f} for Appointment #{appt.appointment_id} has been confirmed by {current_shop.shop_name}. Payment Receipt: {receipt.receipt_number}.",
            notification_type="vision_test",
            reference_id=appt.appointment_id
        )
        db.add(notif)

    db.commit()
    db.refresh(appt)
    db.refresh(receipt)

    return {
        "status": "success",
        "message": f"Cash collection of ₹{receipt.amount:.2f} confirmed for Appointment #{appt.appointment_id}. Official paid receipt {receipt.receipt_number} generated.",
        "receipt": {
            "id": receipt.id,
            "receipt_number": receipt.receipt_number,
            "amount": receipt.amount,
            "payment_status": receipt.payment_status,
            "paid_at": receipt.paid_at.strftime("%d %b %Y, %I:%M %p") if receipt.paid_at else None,
            "transaction_id": receipt.transaction_id
        }
    }


@router.post("/shop/receipts/orders/{order_id}/mark-failed")
def mark_order_payment_failed(
    order_id: int,
    req: MarkPaymentFailedRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    If cash collection was refused or payment failed, mark status as Failed.
    Does NOT issue a paid receipt.
    """
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.shop_id == current_shop.id
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    order.payment_status = "Failed"
    receipt = get_or_create_payment_receipt_for_order(db, order, shop=current_shop)
    receipt.payment_status = "Failed"
    receipt.notes = f"Payment marked Failed: {req.reason}"
    db.commit()

    return {
        "status": "success",
        "message": f"Order #{order.order_number} payment status marked Failed. No paid receipt issued."
    }


@router.post("/shop/receipts/appointments/{appt_id}/mark-failed")
def mark_appointment_payment_failed(
    appt_id: int,
    req: MarkPaymentFailedRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    If cash collection was refused or appointment payment failed, mark status as Failed.
    Does NOT issue a paid receipt.
    """
    appt_query = db.query(Appointment).filter(Appointment.id == appt_id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    appt.payment_status = "Failed"
    receipt = get_or_create_payment_receipt_for_appointment(db, appt, shop=current_shop)
    receipt.payment_status = "Failed"
    receipt.notes = f"Payment marked Failed: {req.reason}"
    db.commit()

    return {
        "status": "success",
        "message": f"Appointment #{appt.appointment_id} payment status marked Failed. No paid receipt issued."
    }
