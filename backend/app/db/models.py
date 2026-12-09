import datetime
from sqlalchemy import Column, Integer, String, Float, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base

class Shop(Base):
    __tablename__ = "shops"

    id = Column(Integer, primary_key=True, index=True)
    owner_name = Column(String(150), nullable=False)
    shop_name = Column(String(150), nullable=False, index=True)
    mobile_number = Column(String(20), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    shop_address = Column(Text, nullable=False)
    password_hash = Column(String(255), nullable=False)
    subscription_plan = Column(String(50), default="Pro Store")
    operating_hours = Column(String(200), default="09:00 AM - 08:00 PM, Mon-Sat")
    home_visit_available = Column(Boolean, default=True)
    shop_info = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    products = relationship("Product", back_populates="shop", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="shop", cascade="all, delete-orphan")
    doctors = relationship("Doctor", back_populates="shop", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="shop")

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    mobile = Column(String(20), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    address = Column(Text, nullable=True)
    password_hash = Column(String(255), nullable=False)
    face_shape = Column(String(50), nullable=True)
    ipd_mm = Column(Float, nullable=True)
    skin_tone = Column(String(50), nullable=True)
    undertone = Column(String(50), nullable=True)
    last_exam_date = Column(DateTime, nullable=True)
    reminder_interval_months = Column(Integer, default=12)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    orders = relationship("Order", back_populates="customer")
    frame_picks = relationship("CustomerFramePick", back_populates="customer", cascade="all, delete-orphan")
    cart_items = relationship("CartItem", back_populates="customer", cascade="all, delete-orphan")
    notifications = relationship("CustomerNotification", back_populates="customer", cascade="all, delete-orphan")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(100), index=True, nullable=False) # e.g. "FR001"
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    
    brand = Column(String(100), nullable=False)
    name = Column(String(150), nullable=False) # Frame Name
    shape = Column(String(50), nullable=False) # Round, Rectangle, Square, Aviator, Cat-Eye, Oval, Geometric, Browline
    material = Column(String(100), nullable=False) # Acetate, Titanium, Metal, TR90, Wood, Mixed
    color = Column(String(50), nullable=False) # Black, Gold, Silver, Tortoise, Blue, Red, Clear, etc.
    frame_type = Column(String(50), nullable=False) # Full Rim, Semi-Rimless, Rimless
    size = Column(String(50), nullable=False) # e.g. "50-18-140" or "Medium"
    
    # Specific Physical Dimensions (Boxing system mm)
    lens_width_mm = Column(Float, nullable=True) # A
    bridge_width_mm = Column(Float, nullable=True) # DBL
    temple_length_mm = Column(Float, nullable=True) # Temple
    frame_width_mm = Column(Float, nullable=True) # Total width
    lens_height_mm = Column(Float, nullable=True) # B
    
    price = Column(Float, nullable=False)
    cost_price = Column(Float, nullable=True)
    category = Column(String(80), nullable=True) # Sunglasses, Computer Glasses, Reading Glasses, Premium Frames, etc.
    stock_quantity = Column(Integer, default=1)
    gender_category = Column(String(50), default="Unisex") # Men, Women, Unisex, Kids
    description = Column(Text, nullable=True)
    
    # Multi-angle product imagery
    front_image = Column(String(500), nullable=False)
    side_image = Column(String(500), nullable=True)
    angled_image = Column(String(500), nullable=True)
    
    is_active = Column(Boolean, default=True)
    is_sample_demo = Column(Boolean, default=False)
    view_count = Column(Integer, default=0)
    selection_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    shop = relationship("Shop", back_populates="products")
    orders = relationship("Order", back_populates="product")
    cart_items = relationship("CartItem", back_populates="product", cascade="all, delete-orphan")

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_number = Column(String(50), unique=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    customer_email = Column(String(150), nullable=True)
    customer_address = Column(Text, nullable=True)
    
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_code = Column(String(100), nullable=False)
    product_name = Column(String(150), nullable=False)
    
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
    status = Column(String(50), default="Pending") # Pending, Confirmed, Preparing Lenses, Dispatched, Delivered, Completed, Rejected, Cancelled
    status_history_json = Column(Text, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    
    # Prescription & Service linkage
    has_prescription = Column(Boolean, default=False)
    prescription_url = Column(String(500), nullable=True)
    prescription_text = Column(Text, nullable=True)
    is_home_trial = Column(Boolean, default=False)
    is_vision_test_required = Column(Boolean, default=False)
    
    notes = Column(Text, nullable=True)
    payment_status = Column(String(50), default="Pending") # Pending, Paid, Failed
    payment_method = Column(String(50), default="Cash on Delivery") # Cash on Delivery, Store Direct UPI, Store POS Card
    transaction_id = Column(String(100), nullable=True)
    paid_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    shop = relationship("Shop", back_populates="orders")
    customer = relationship("Customer", back_populates="orders")
    product = relationship("Product", back_populates="orders")

class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "ER-2026-78421"
    appointment_type = Column(String(50), nullable=False) # "meeting" or "home_testing"
    service_type = Column(String(50), default="both") # "frame_trial", "vision_test", "both"
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    
    full_name = Column(String(150), nullable=False)
    mobile_number = Column(String(25), nullable=False)
    email = Column(String(150), nullable=False)
    appointment_date = Column(String(20), nullable=False) # YYYY-MM-DD
    appointment_time = Column(String(20), nullable=False) # e.g. "10:30 AM"
    meeting_mode = Column(String(50), nullable=True) # "Online" or "In Person" (for meetings)
    home_address = Column(Text, nullable=True) # for home testing
    purpose = Column(String(200), nullable=False) # Purpose of Meeting or Type of Test
    additional_message = Column(Text, nullable=True)
    status = Column(String(50), default="Pending") # Pending, Confirmed, Rejected, Completed, Cancelled
    status_history_json = Column(Text, nullable=True)
    visit_status = Column(String(50), default="Pending") # Pending, Accepted, Scheduled, In Progress, Final Frame Selected, Completed, Rejected
    rejection_reason = Column(Text, nullable=True)
    
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True, index=True)
    doctor_notes = Column(Text, nullable=True)
    
    # Prescription & Vision Exam data
    has_prescription = Column(Boolean, default=False)
    prescription_file = Column(String(500), nullable=True)
    prescription_data_json = Column(Text, nullable=True) # JSON of SPH, CYL, AXIS, ADD for OD/OS
    raw_ocr_json = Column(Text, nullable=True)
    verification_status = Column(String(50), default="Awaiting Customer Confirmation")
    verified_by_doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True)
    verified_by_doctor_name = Column(String(150), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    
    # Final chosen frame from trial
    final_selected_frame_id = Column(String(100), nullable=True)
    payment_status = Column(String(50), default="Pending") # Pending, Paid, Waived
    payment_method = Column(String(50), default="Cash on Visit") # Cash on Visit, Store Direct UPI, Waived
    consultation_fee = Column(Float, default=250.0)
    paid_at = Column(DateTime, nullable=True)
    transaction_id = Column(String(100), nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Face Analysis & Biometrics transferred from facial scan
    face_shape = Column(String(50), nullable=True)
    ipd_mm = Column(Float, nullable=True)
    eye_shape = Column(String(50), nullable=True)
    face_width_mm = Column(Float, nullable=True)
    face_length_mm = Column(Float, nullable=True)
    jaw_width_mm = Column(Float, nullable=True)
    skin_tone = Column(String(50), nullable=True)
    undertone = Column(String(50), nullable=True)
    head_circumference_cm = Column(Float, nullable=True)
    face_sketch_image = Column(Text, nullable=True)
    face_analysis_summary = Column(Text, nullable=True)
    selected_frames_json = Column(Text, nullable=True) # JSON list of selected frames for home visit trial (max 10)

    doctor = relationship("Doctor", back_populates="appointments", foreign_keys=[doctor_id])
    shop = relationship("Shop", back_populates="appointments")
    customer = relationship("Customer", foreign_keys=[customer_id])

class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    mobile = Column(String(25), nullable=False)
    specialization = Column(String(100), default="Optometrist")
    qualification = Column(String(100), default="B.Optom / M.Optom")
    registration_number = Column(String(50), nullable=True)
    password_hash = Column(String(255), nullable=False)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True, index=True)
    available_days = Column(String(200), default="Mon,Tue,Wed,Thu,Fri,Sat")
    available_hours = Column(String(100), default="09:00 AM - 06:00 PM")
    profile_photo = Column(String(500), nullable=True)
    is_available = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    shop = relationship("Shop", back_populates="doctors")
    appointments = relationship("Appointment", back_populates="doctor", foreign_keys="[Appointment.doctor_id]")

class FrameView(Base):
    __tablename__ = "frame_views"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(String(100), nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    viewed_at = Column(DateTime, default=datetime.datetime.utcnow)

class CustomerFramePick(Base):
    __tablename__ = "customer_frame_picks"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    product_id = Column(String(100), nullable=False, index=True) # Product code or DB ID
    brand = Column(String(100), nullable=True)
    name = Column(String(150), nullable=False)
    shape = Column(String(50), nullable=True) # Round, Rectangle, Square, Aviator, Cat-Eye, Oval, etc.
    color = Column(String(50), nullable=True) # Black, Gold, Silver, Tortoise, Blue, Brown, etc.
    price = Column(Float, nullable=True)
    material = Column(String(100), nullable=True)
    front_image = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    customer = relationship("Customer", back_populates="frame_picks")

class CartItem(Base):
    __tablename__ = "cart_items"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, default=1)
    selected_for_trial = Column(Boolean, default=False)
    requirement_id = Column(Integer, ForeignKey("customer_requirements.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    customer = relationship("Customer", back_populates="cart_items")
    product = relationship("Product", back_populates="cart_items")
    requirement = relationship("CustomerRequirement")

class CustomerNotification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True, index=True)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), default="order") # 'order', 'home_trial', 'vision_test', 'prescription', 'reminder'
    reference_id = Column(String(100), nullable=True) # order_number or appointment_id
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    customer = relationship("Customer", back_populates="notifications")

class AppointmentReceipt(Base):
    __tablename__ = "appointment_receipts"

    id = Column(Integer, primary_key=True, index=True)
    receipt_number = Column(String(60), unique=True, index=True, nullable=False) # e.g. "ACR-20261125-98214"
    appointment_id = Column(Integer, ForeignKey("appointments.id", ondelete="CASCADE"), nullable=False, index=True)
    appointment_code = Column(String(50), index=True, nullable=False) # e.g. "ER-2026-38937"
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True, index=True)

    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(25), nullable=False)
    customer_email = Column(String(150), nullable=True)

    shop_name = Column(String(150), nullable=False)
    shop_phone = Column(String(25), nullable=True)
    shop_email = Column(String(150), nullable=True)
    shop_address = Column(Text, nullable=True)

    optometrist_name = Column(String(150), nullable=True)
    appointment_date = Column(String(20), nullable=False)
    appointment_time = Column(String(20), nullable=False)
    service_type = Column(String(100), nullable=False)
    appointment_location = Column(Text, nullable=True)
    confirmation_date = Column(DateTime, default=datetime.datetime.utcnow)
    appointment_status = Column(String(50), default="Confirmed")
    
    version = Column(Integer, default=1)
    reschedule_history = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    appointment = relationship("Appointment")
    customer = relationship("Customer")
    shop = relationship("Shop")
    doctor = relationship("Doctor")

class PaymentReceipt(Base):
    __tablename__ = "payment_receipts"

    id = Column(Integer, primary_key=True, index=True)
    receipt_number = Column(String(60), unique=True, index=True, nullable=False) # e.g. "PR-20261125-48192"
    receipt_type = Column(String(30), default="Order") # "Order" or "Appointment"
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True, index=True)
    order_number = Column(String(50), nullable=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"), nullable=True, index=True)
    appointment_code = Column(String(50), nullable=True, index=True)

    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)

    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(25), nullable=False)
    customer_email = Column(String(150), nullable=True)

    shop_name = Column(String(150), nullable=False)
    shop_phone = Column(String(25), nullable=True)
    shop_email = Column(String(150), nullable=True)
    shop_address = Column(Text, nullable=True)

    description = Column(Text, nullable=False)
    invoice_number = Column(String(60), nullable=True, index=True)
    unit_price = Column(Float, nullable=True)
    quantity = Column(Integer, default=1)
    subtotal = Column(Float, nullable=True)
    tax_rate = Column(Float, default=12.0)
    tax_amount = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="₹")
    payment_method = Column(String(50), default="Cash on Delivery") # "Cash on Delivery", "Cash on Visit", "Store Direct UPI", "Store POS Card"
    transaction_id = Column(String(100), nullable=True)
    payment_status = Column(String(30), default="Pending") # "Pending", "Paid", "Failed"
    paid_at = Column(DateTime, nullable=True)
    cash_collected_by = Column(String(150), nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    customer = relationship("Customer")
    shop = relationship("Shop")
    order = relationship("Order")
    appointment = relationship("Appointment")

class LensProduct(Base):
    __tablename__ = "lens_products"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    lens_code = Column(String(50), nullable=False)
    name = Column(String(150), nullable=False)
    lens_type = Column(String(100), nullable=False) # "single_vision", "computer", "reading", "progressive", "photochromic", "polarized"
    coating = Column(String(150), nullable=False)
    price = Column(Float, nullable=False)
    stock_quantity = Column(Integer, default=50)
    is_active = Column(Boolean, default=True)
    description = Column(Text, nullable=True)
    suitability = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    shop = relationship("Shop")

class CustomerRequirement(Base):
    __tablename__ = "customer_requirements"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    selected_purposes_json = Column(Text, nullable=False)
    existing_prescription_status = Column(String(100), nullable=False)
    prescription_date = Column(String(50), nullable=True)
    prescription_entry_type = Column(String(50), nullable=True) # "upload", "manual", "book_test", "none"
    prescription_file_url = Column(String(500), nullable=True)
    manual_prescription_json = Column(Text, nullable=True)
    raw_ocr_json = Column(Text, nullable=True)
    ocr_quality_json = Column(Text, nullable=True)
    ocr_status = Column(String(50), default="Pending")
    is_confirmed_by_customer = Column(Boolean, default=False)
    customer_confirmed_at = Column(DateTime, nullable=True)
    verification_status = Column(String(50), default="Awaiting Customer Confirmation")
    verified_by_doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=True)
    verified_by_doctor_name = Column(String(150), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    doctor_verification_notes = Column(Text, nullable=True)
    selected_lens_preferences_json = Column(Text, nullable=False)
    recommended_lens_id = Column(Integer, ForeignKey("lens_products.id"), nullable=True)
    recommended_lens_name = Column(String(150), nullable=True)
    is_vision_test_requested = Column(Boolean, default=False)
    preferred_test_date = Column(String(50), nullable=True)
    preferred_test_time = Column(String(50), nullable=True)
    is_frame_trial_requested = Column(Boolean, default=False)
    selected_cart_product_ids_json = Column(Text, nullable=True)
    target_shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True, index=True)
    status = Column(String(50), default="Saved")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    customer = relationship("Customer")
    shop = relationship("Shop")
    recommended_lens = relationship("LensProduct")
