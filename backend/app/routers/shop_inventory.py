import os
import re
import datetime
import io
import csv
import json
import openpyxl
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, Response
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from ..db.database import get_db
from ..db.models import Shop, Product, Order, Customer, CustomerFramePick, Appointment, Doctor, FrameView, CustomerNotification, CartItem, CustomerRequirement, LensProduct, PaymentReceipt
from ..utils.status_history import unpack_status_history, append_status_history
from .shop_auth import get_current_shop, hash_password

router = APIRouter(prefix="/api/shop", tags=["Shop Inventory & Dashboard"])

# UPLOADS FOLDER FOR PRODUCT IMAGES
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Exact normalized token mappings - strictly no substring search
HEADER_MAPPINGS = {
    'brand': {'brandname', 'brand'},
    'name': {'productname', 'framename', 'producttitle', 'title'},
    'pid': {'framemodel', 'framemodelproductid', 'modelid', 'model', 'productid', 'productcode', 'framecode', 'code'},
    'description': {'description', 'productdescription', 'desc', 'details'},
    'price': {'price', 'sellingprice', 'mrp', 'unitprice', 'rate'},
    'cost_price': {'costprice', 'cost', 'wholesaleprice', 'purchaseprice'},
    'category': {'category', 'productcategory', 'eyewearcategory'},
    'material': {'material', 'framematerial'},
    'color': {'colour', 'color', 'framecolour', 'framecolor'},
    'shape': {'frameshape', 'shape'},
    'dimensions': {'framedimensions', 'dimensions', 'dimension', 'size', 'framesize'},
    'lens_w': {'lenswidthmm', 'lenswidth', 'lensw', 'lenswidthinmm', 'lenswidtha'},
    'bridge_w': {'bridgewidthmm', 'bridgewidth', 'bridgew', 'bridgewidthinmm', 'bridgedbl'},
    'temple_l': {'templelengthmm', 'templelength', 'templel', 'templelengthinmm'},
    'stock': {'stockquantity', 'stock', 'quantity', 'qty', 'stockqty'},
    'image': {'productimagereference', 'productimage', 'imagereference', 'imageurl', 'image', 'frontimage', 'frontimg', 'imagepath'},
    'frame_type': {'frametype', 'type', 'rim'},
    'gender': {'gender', 'gendercategory'}
}

# Positional fallback ONLY if standard 14 template columns were provided
STANDARD_14_EXACT = [
    "brand", "name", "pid", "description", "price",
    "material", "color", "shape", "dimensions",
    "lens_w", "bridge_w", "temple_l", "stock", "image"
]

class ProductCreateRequest(BaseModel):
    product_id: Optional[str] = None
    brand: str
    name: str
    shape: str
    material: str
    color: str
    frame_type: str = "Full Rim"
    size: str = "Medium"
    lens_width_mm: Optional[float] = None
    bridge_width_mm: Optional[float] = None
    temple_length_mm: Optional[float] = None
    frame_width_mm: Optional[float] = None
    lens_height_mm: Optional[float] = None
    price: float
    cost_price: Optional[float] = None
    category: Optional[str] = None
    stock_quantity: int = 1
    gender_category: str = "Unisex"
    is_sample_demo: Optional[bool] = False
    description: Optional[str] = None
    front_image: Optional[str] = None
    side_image: Optional[str] = None
    angled_image: Optional[str] = None

class ProductUpdateRequest(BaseModel):
    brand: Optional[str] = None
    name: Optional[str] = None
    shape: Optional[str] = None
    material: Optional[str] = None
    color: Optional[str] = None
    frame_type: Optional[str] = None
    size: Optional[str] = None
    lens_width_mm: Optional[float] = None
    bridge_width_mm: Optional[float] = None
    temple_length_mm: Optional[float] = None
    frame_width_mm: Optional[float] = None
    lens_height_mm: Optional[float] = None
    price: Optional[float] = None
    cost_price: Optional[float] = None
    category: Optional[str] = None
    stock_quantity: Optional[int] = None
    gender_category: Optional[str] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None
    front_image: Optional[str] = None
    side_image: Optional[str] = None
    angled_image: Optional[str] = None

class ProductStatusUpdate(BaseModel):
    is_active: bool

class PriceUpdate(BaseModel):
    price: float

class StockUpdate(BaseModel):
    stock_quantity: int

class OrderStatusUpdate(BaseModel):
    status: str
    rejection_reason: Optional[str] = None

# ----------------- MODULE 2: DASHBOARD STATS -----------------

@router.get("/dashboard/stats")
def get_dashboard_stats(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    # Restrict optometrist role from viewing store commercial revenue or products
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        opt_id = getattr(current_shop, "_optometrist_id", None)
        assigned_vts = db.query(Appointment).filter(Appointment.doctor_id == opt_id, Appointment.service_type.in_(["vision_test", "both"])).count()
        assigned_trials = db.query(Appointment).filter(Appointment.doctor_id == opt_id, Appointment.service_type == "frame_trial").count()
        completed = db.query(Appointment).filter(Appointment.doctor_id == opt_id, Appointment.status == "Completed").count()
        return {
            "shop_name": current_shop.shop_name,
            "owner_name": current_shop.owner_name,
            "caller_role": "optometrist",
            "total_products": 0,
            "total_frames": 0,
            "available_stock": 0,
            "out_of_stock_products": 0,
            "total_customers": 0,
            "total_orders": 0,
            "sales_overview": {
                "total_revenue": 0.0,
                "currency": "₹",
                "recent_orders_count": 0
            },
            "product_categories": {},
            "recent_orders": [],
            "assigned_vision_tests": assigned_vts,
            "assigned_home_trials": assigned_trials,
            "completed_appointments": completed
        }

    products = db.query(Product).filter(Product.shop_id == current_shop.id, Product.is_active == True).all()
    
    total_products = len(products)
    total_frames = sum(p.stock_quantity for p in products)
    available_stock = sum(p.stock_quantity for p in products if p.stock_quantity > 0)
    out_of_stock = sum(1 for p in products if p.stock_quantity <= 0)

    # Categories breakdown
    category_counts = {}
    for p in products:
        c = p.shape or "Other"
        category_counts[c] = category_counts.get(c, 0) + 1

    # Orders & revenue/profit analytics for this shop
    orders = db.query(Order).filter(Order.shop_id == current_shop.id).order_by(Order.created_at.desc()).all()
    total_orders = len(orders)
    active_orders = [o for o in orders if (o.status or "") not in ("Rejected", "Cancelled")]
    total_order_sales = round(sum(float(o.total_amount or 0) for o in active_orders), 2)
    paid_order_revenue = round(
        sum(float(o.total_amount or 0) for o in active_orders if "paid" in (o.payment_status or "").lower()),
        2
    )
    appt_paid_receipts = db.query(PaymentReceipt).filter(
        PaymentReceipt.shop_id == current_shop.id,
        PaymentReceipt.receipt_type == "Appointment",
        PaymentReceipt.payment_status == "Paid"
    ).all()
    home_test_revenue = round(sum(float(r.amount or 0) for r in appt_paid_receipts), 2)
    total_sales = round(total_order_sales + home_test_revenue, 2)
    collected_revenue = round(paid_order_revenue + home_test_revenue, 2)
    pending_revenue = round(
        sum(float(o.total_amount or 0) for o in active_orders if "paid" not in (o.payment_status or "").lower()),
        2
    )
    pending_orders_count = sum(1 for o in orders if (o.status or "") in ("Order Placed", "Placed", "Pending", "Waiting for Store Approval"))
    fulfilled_orders_count = sum(
        1 for o in orders if (o.status or "") in ("Confirmed", "Order Accepted", "Preparing Lenses", "Preparing Frames", "Ready for Dispatch", "Dispatched", "Out for Delivery", "Delivered", "Customer Received", "Ready for Pickup", "Completed")
    )
    units_sold = sum(int(o.quantity or 1) for o in active_orders)
    prod_lookup = {p.id: p for p in products}
    total_views_shop = sum(int(p.view_count or 0) for p in products)
    # Use actual Product.cost_price when available; fallback cleanly if missing
    estimated_cost = 0.0
    for o in active_orders:
        qty = int(o.quantity or 1)
        p_obj = prod_lookup.get(o.product_id) or (o.product if hasattr(o, "product") else None)
        u_cost = float(p_obj.cost_price) if (p_obj and p_obj.cost_price is not None) else round(float(o.unit_price or 0) * 0.58, 2)
        estimated_cost += u_cost * qty
    estimated_cost += round(home_test_revenue * 0.58, 2)
    estimated_cost = round(estimated_cost, 2)
    estimated_profit = round(max(0.0, total_sales - estimated_cost), 2)
    profit_margin_pct = round((estimated_profit / total_sales) * 100.0, 1) if total_sales > 0 else 0.0
    realized_profit = round(collected_revenue * (profit_margin_pct / 100.0), 2) if total_sales > 0 else 0.0

    # Sales rate: conversion vs visitors if view data exists, else fulfilled/active ratio
    if total_views_shop > 0 and total_orders > 0:
        sales_rate_pct = round(min(100.0, (total_orders / total_views_shop) * 100.0), 1)
    elif total_orders > 0:
        sales_rate_pct = round((len(active_orders) / total_orders) * 100.0, 1)
    else:
        sales_rate_pct = 0.0
    stock_turnover_pct = round((units_sold / max(1, units_sold + total_frames)) * 100.0, 1) if (units_sold + total_frames) > 0 else 0.0

    shop_appts = db.query(Appointment).filter(
        (Appointment.shop_id == current_shop.id) | ((Appointment.shop_id == None) if current_shop.id == 1 else False),
        Appointment.appointment_type == "home_testing"
    ).all()
    active_appointments_count = len(shop_appts)
    home_visits_count = sum(1 for a in shop_appts if (a.service_type or "both") in ("vision_test", "both"))
    frame_trials_count = sum(1 for a in shop_appts if (a.service_type or "both") in ("frame_trial", "both") or bool(a.selected_frames_json))
    completed_trials_count = sum(1 for a in shop_appts if (a.visit_status or a.status) in ("Completed", "Examination Completed") and ((a.service_type or "both") in ("frame_trial", "both") or bool(a.selected_frames_json)))

    recent_orders = [
        {
            "id": o.id,
            "order_number": o.order_number,
            "customer_name": o.customer_name,
            "customer_phone": o.customer_phone,
            "product_name": o.product_name,
            "product_code": o.product_code,
            "total_amount": o.total_amount,
            "payment_status": o.payment_status,
            "status": o.status,
            "created_at": o.created_at.strftime("%d %b %Y, %I:%M %p") if o.created_at else ""
        }
        for o in orders[:5]
    ]

    # Customers count for this shop (falls back cleanly)
    total_customers = db.query(func.count(Customer.id)).scalar() or 0

    return {
        "shop_id": current_shop.id,
        "shop_name": current_shop.shop_name,
        "owner_name": current_shop.owner_name,
        "total_products": total_products,
        "total_frames": total_frames,
        "available_stock": available_stock,
        "out_of_stock_products": out_of_stock,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "pending_orders_count": pending_orders_count,
        "fulfilled_orders_count": fulfilled_orders_count,
        "active_appointments_count": active_appointments_count,
        "home_visits_count": home_visits_count,
        "frame_trials_count": frame_trials_count,
        "completed_trials_count": completed_trials_count,
        "total_visitors": total_views_shop,
        "sales_overview": {
            "total_revenue": total_sales,
            "collected_revenue": collected_revenue,
            "pending_revenue": pending_revenue,
            "home_test_revenue": home_test_revenue,
            "estimated_cost": estimated_cost,
            "estimated_profit": estimated_profit,
            "realized_profit": realized_profit,
            "profit_margin_pct": profit_margin_pct,
            "sales_rate_pct": sales_rate_pct,
            "stock_turnover_pct": stock_turnover_pct,
            "units_sold": units_sold,
            "currency": "₹",
            "recent_orders_count": len(recent_orders)
        },
        "product_categories": category_counts,
        "recent_orders": recent_orders
    }

@router.get("/analytics")
def get_shop_analytics(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """Real database-backed store analytics: time-series revenue, top frames, brands, categories, and order breakdown."""
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from viewing commercial analytics.")

    now = datetime.datetime.utcnow()
    today_date = now.date()
    week_ago = now - datetime.timedelta(days=7)
    month_ago = now - datetime.timedelta(days=30)

    products = db.query(Product).filter(Product.shop_id == current_shop.id).all()
    prod_map = {p.id: p for p in products}
    orders = db.query(Order).filter(Order.shop_id == current_shop.id).order_by(Order.created_at.desc()).all()
    active_orders = [o for o in orders if (o.status or "") not in ("Rejected", "Cancelled")]

    total_orders = len(orders)
    completed_orders = sum(1 for o in orders if (o.status or "") in ("Delivered", "Completed", "Customer Received", "Ready for Pickup"))
    pending_orders = sum(1 for o in orders if (o.status or "") in ("Order Placed", "Placed", "Pending", "Waiting for Store Approval", "Confirmed", "Order Accepted", "Preparing Lenses", "Preparing Frames", "Ready for Dispatch", "Dispatched", "Out for Delivery"))
    cancelled_orders = sum(1 for o in orders if (o.status or "") in ("Rejected", "Cancelled"))

    total_sales = round(sum(float(o.total_amount or 0) for o in active_orders), 2)
    monthly_revenue = round(sum(float(o.total_amount or 0) for o in active_orders if o.created_at and o.created_at >= month_ago), 2)
    weekly_revenue = round(sum(float(o.total_amount or 0) for o in active_orders if o.created_at and o.created_at >= week_ago), 2)
    daily_revenue = round(sum(float(o.total_amount or 0) for o in active_orders if o.created_at and o.created_at.date() == today_date), 2)

    estimated_cost = 0.0
    frame_agg = {}
    brand_agg = {}
    cat_agg = {}

    for o in active_orders:
        qty = int(o.quantity or 1)
        amt = float(o.total_amount or 0)
        p_obj = prod_map.get(o.product_id) or o.product
        u_cost = float(p_obj.cost_price) if (p_obj and p_obj.cost_price is not None) else round(float(o.unit_price or 0) * 0.58, 2)
        estimated_cost += u_cost * qty

        fkey = o.product_code or str(o.product_id)
        if fkey not in frame_agg:
            frame_agg[fkey] = {"product_code": fkey, "name": o.product_name, "brand": p_obj.brand if p_obj else "EyeReach", "units": 0, "revenue": 0.0}
        frame_agg[fkey]["units"] += qty
        frame_agg[fkey]["revenue"] = round(frame_agg[fkey]["revenue"] + amt, 2)

        b_name = (p_obj.brand if p_obj and p_obj.brand else "EyeReach")
        if b_name not in brand_agg:
            brand_agg[b_name] = {"brand": b_name, "units": 0, "revenue": 0.0}
        brand_agg[b_name]["units"] += qty
        brand_agg[b_name]["revenue"] = round(brand_agg[b_name]["revenue"] + amt, 2)

        c_name = (p_obj.category if p_obj and p_obj.category else (p_obj.gender_category if p_obj else "Unisex")) or "Unisex"
        if c_name not in cat_agg:
            cat_agg[c_name] = {"category": c_name, "units": 0, "revenue": 0.0}
        cat_agg[c_name]["units"] += qty
        cat_agg[c_name]["revenue"] = round(cat_agg[c_name]["revenue"] + amt, 2)

    estimated_profit = round(max(0.0, total_sales - estimated_cost), 2)

    # Daily trend for last 7 days
    daily_series = []
    for d_off in range(6, -1, -1):
        day = today_date - datetime.timedelta(days=d_off)
        day_rev = round(sum(float(o.total_amount or 0) for o in active_orders if o.created_at and o.created_at.date() == day), 2)
        day_cnt = sum(1 for o in active_orders if o.created_at and o.created_at.date() == day)
        daily_series.append({"label": day.strftime("%d %b"), "revenue": day_rev, "orders": day_cnt})

    # Monthly trend for last 6 months
    monthly_series = []
    for m_off in range(5, -1, -1):
        # Compute month/year step accurately
        yr = today_date.year
        mo = today_date.month - m_off
        while mo <= 0:
            mo += 12
            yr -= 1
        m_rev = round(sum(float(o.total_amount or 0) for o in active_orders if o.created_at and o.created_at.year == yr and o.created_at.month == mo), 2)
        m_cnt = sum(1 for o in active_orders if o.created_at and o.created_at.year == yr and o.created_at.month == mo)
        monthly_series.append({"label": datetime.date(yr, mo, 1).strftime("%b %Y"), "revenue": m_rev, "orders": m_cnt})

    best_selling_frames = sorted(frame_agg.values(), key=lambda x: (x["units"], x["revenue"]), reverse=True)[:5]
    popular_brands = sorted(brand_agg.values(), key=lambda x: (x["revenue"], x["units"]), reverse=True)[:6]
    category_performance = sorted(cat_agg.values(), key=lambda x: (x["revenue"], x["units"]), reverse=True)

    return {
        "has_data": len(active_orders) > 0,
        "total_sales": total_sales,
        "monthly_revenue": monthly_revenue,
        "weekly_revenue": weekly_revenue,
        "daily_revenue": daily_revenue,
        "estimated_profit": estimated_profit,
        "total_orders": total_orders,
        "completed_orders": completed_orders,
        "pending_orders": pending_orders,
        "cancelled_orders": cancelled_orders,
        "best_selling_frames": best_selling_frames,
        "popular_brands": popular_brands,
        "category_performance": category_performance,
        "daily_sales_series": daily_series,
        "monthly_sales_series": monthly_series,
    }

# ----------------- MODULE 3: FRAME INVENTORY CRUD -----------------

@router.get("/products")
def list_shop_products(
    search: Optional[str] = None,
    shape: Optional[str] = None,
    material: Optional[str] = None,
    gender: Optional[str] = None,
    category: Optional[str] = None,
    stock_status: Optional[str] = None, # 'in_stock' | 'out_of_stock'
    include_inactive: bool = False,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    query = db.query(Product).filter(Product.shop_id == current_shop.id)
    if not include_inactive:
        query = query.filter(Product.is_active == True)

    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            (Product.name.ilike(s)) |
            (Product.brand.ilike(s)) |
            (Product.product_id.ilike(s)) |
            (Product.color.ilike(s))
        )

    if shape and shape != "All":
        query = query.filter(Product.shape.ilike(shape))

    if material and material != "All":
        query = query.filter(Product.material.ilike(material))

    if gender and gender != "All":
        query = query.filter(Product.gender_category.ilike(gender))

    if category and category != "All":
        query = query.filter(Product.category.ilike(category))

    if stock_status == "in_stock":
        query = query.filter(Product.stock_quantity > 0)
    elif stock_status == "out_of_stock":
        query = query.filter(Product.stock_quantity <= 0)

    products = query.order_by(Product.created_at.desc()).all()

    return {
        "shop_id": current_shop.id,
        "shop_name": current_shop.shop_name,
        "total": len(products),
        "products": [
            {
                "id": p.id,
                "shop_id": p.shop_id,
                "product_id": p.product_id,
                "brand": p.brand,
                "name": p.name,
                "shape": p.shape,
                "material": p.material,
                "color": p.color,
                "frame_type": p.frame_type,
                "size": p.size,
                "lens_width_mm": p.lens_width_mm,
                "bridge_width_mm": p.bridge_width_mm,
                "temple_length_mm": p.temple_length_mm,
                "frame_width_mm": p.frame_width_mm,
                "lens_height_mm": p.lens_height_mm,
                "price": p.price,
                "cost_price": p.cost_price if p.cost_price is not None else round(float(p.price or 0) * 0.58, 2),
                "category": p.category or p.gender_category or "Unisex",
                "stock_quantity": p.stock_quantity,
                "gender_category": p.gender_category,
                "is_active": p.is_active,
                "is_sample_demo": bool(p.is_sample_demo),
                "availability_status": "Disabled" if not p.is_active else ("In Stock" if (p.stock_quantity or 0) > 0 else "Out of Stock"),
                "description": p.description,
                "front_image": p.front_image,
                "side_image": p.side_image or p.front_image,
                "angled_image": p.angled_image or p.front_image,
                "created_at": p.created_at.strftime("%Y-%m-%d") if p.created_at else ""
            }
            for p in products
        ]
    }

@router.get("/products/{id}")
def get_shop_product(id: int, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == id, Product.shop_id == current_shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found in your inventory.")
    return product

@router.post("/products")
def create_shop_product(req: ProductCreateRequest, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    # Auto-generate Product ID if missing
    pid = (req.product_id or "").strip()
    if not pid:
        highest_prod = db.query(Product).order_by(Product.id.desc()).first()
        next_num = (highest_prod.id + 1) if highest_prod else 1
        pid = f"FR{next_num:03d}"
    
    # Check for duplicate Product ID in this shop
    dup = db.query(Product).filter(
        Product.shop_id == current_shop.id,
        Product.product_id == pid,
        Product.is_active == True
    ).first()
    if dup:
        raise HTTPException(status_code=400, detail=f"Product ID '{pid}' already exists in your shop.")

    # Default to a real optical frame image if not provided
    front_img = (req.front_image or "").strip()
    if not front_img or front_img.endswith(".svg"):
        front_img = "/frames/kaggle/0_mt6960_0.png"

    side_img = (req.side_image or "").strip() or front_img
    angled_img = (req.angled_image or "").strip() or front_img

    if req.price < 0:
        raise HTTPException(status_code=400, detail="Selling price cannot be negative.")
    if req.stock_quantity < 0:
        raise HTTPException(status_code=400, detail="Stock quantity cannot be negative.")
    resolved_cost = float(req.cost_price) if req.cost_price is not None else round(float(req.price) * 0.58, 2)
    resolved_category = (req.category or req.gender_category or "Unisex").strip()

    new_prod = Product(
        product_id=pid,
        shop_id=current_shop.id,
        brand=req.brand.strip(),
        name=req.name.strip(),
        shape=req.shape.strip(),
        material=req.material.strip(),
        color=req.color.strip(),
        frame_type=req.frame_type.strip(),
        size=req.size.strip(),
        lens_width_mm=req.lens_width_mm,
        bridge_width_mm=req.bridge_width_mm,
        temple_length_mm=req.temple_length_mm,
        frame_width_mm=req.frame_width_mm or (2 * (req.lens_width_mm or 50) + (req.bridge_width_mm or 18)),
        lens_height_mm=req.lens_height_mm,
        price=req.price,
        cost_price=resolved_cost,
        category=resolved_category,
        stock_quantity=req.stock_quantity,
        gender_category=req.gender_category.strip(),
        description=req.description,
        front_image=front_img,
        side_image=side_img,
        angled_image=angled_img,
        view_count=0,
        selection_count=0,
        is_sample_demo=bool(req.is_sample_demo),
        is_active=True
    )
    db.add(new_prod)
    db.commit()
    db.refresh(new_prod)

    return {"status": "success", "message": f"Frame '{new_prod.name}' added successfully to inventory.", "product": new_prod}

@router.put("/products/{id}")
def update_shop_product(id: int, req: ProductUpdateRequest, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    product = db.query(Product).filter(Product.id == id, Product.shop_id == current_shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found in your inventory.")

    for field, val in req.model_dump(exclude_unset=True).items():
        setattr(product, field, val)

    db.commit()
    db.refresh(product)
    return {"status": "success", "message": f"Product '{product.name}' updated successfully.", "product": product}

@router.delete("/products/{id}")
def delete_shop_product(id: int, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    # Find product by id and current shop
    product = db.query(Product).filter(Product.id == id, Product.shop_id == current_shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found in your inventory.")

    prod_name = product.name
    prod_code = product.product_id

    # 1. Clean up from CustomerFramePick if referenced
    db.query(CustomerFramePick).filter(
        (CustomerFramePick.product_id == prod_code) | 
        (CustomerFramePick.product_id == str(product.id))
    ).delete(synchronize_session=False)

    # 2. Check if order references this product
    order_count = db.query(Order).filter(Order.product_id == product.id).count()
    if order_count > 0:
        # Soft-delete to preserve business order history, while removing from inventory & catalog
        product.is_active = False
        db.commit()
        return {"status": "success", "message": f"Frame '{prod_name}' has been successfully deleted from inventory."}
    else:
        # Hard delete if no orders exist
        db.delete(product)
        db.commit()
        return {"status": "success", "message": f"Frame '{prod_name}' has been successfully deleted from inventory."}

@router.patch("/products/{id}/price")
def update_product_price(id: int, req: PriceUpdate, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    product = db.query(Product).filter(Product.id == id, Product.shop_id == current_shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    product.price = req.price
    db.commit()
    return {"status": "success", "message": f"Price updated to ₹{product.price}.", "price": product.price}

@router.patch("/products/{id}/stock")
def update_product_stock(id: int, req: StockUpdate, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    product = db.query(Product).filter(Product.id == id, Product.shop_id == current_shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    product.stock_quantity = max(0, req.stock_quantity)
    db.commit()
    return {"status": "success", "message": f"Stock quantity updated to {product.stock_quantity}.", "stock": product.stock_quantity}

@router.patch("/products/{id}/status")
def toggle_product_active_status(id: int, req: ProductStatusUpdate, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    product = db.query(Product).filter(Product.id == id, Product.shop_id == current_shop.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found in your inventory.")
    product.is_active = bool(req.is_active)
    db.commit()
    state_label = "enabled" if product.is_active else "disabled"
    return {"status": "success", "message": f"Frame '{product.name}' has been {state_label}.", "is_active": product.is_active}

# ----------------- MODULE 4: BULK UPLOAD & TEMPLATE -----------------

@router.get("/template")
def download_template(format: str = Query("csv", pattern="^(csv|xlsx)$")):
    headers = [
        "Brand Name", "Product Name", "Frame Model", "Description", "Price",
        "Material", "Colour", "Frame Shape", "Frame Dimensions", "Lens Width (mm)",
        "Bridge Width (mm)", "Temple Length (mm)", "Stock Quantity", "Product Image Reference"
    ]
    sample_row = [
        "Ray-Ban", "Classic Round Acetate", "RB-3447-01",
        "Handcrafted premium round optical spectacles with high-clarity acetate rim.",
        "2499", "Acetate", "Black", "Round", "50-18-140", "50", "18", "140", "15",
        "/frames/kaggle/0_mt6960_0.png"
    ]

    if format == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(headers)
        writer.writerow(sample_row)
        csv_data = output.getvalue()
        return Response(
            content=csv_data,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=EyeReach_Inventory_Template.csv"}
        )
    else:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Frame Inventory"
        ws.append(headers)
        ws.append(sample_row)
        for col in ws.columns:
            max_len = max(len(str(cell.value or "")) for cell in col)
            ws.column_dimensions[col[0].column_letter].width = max(max_len + 4, 14)

        buf = io.BytesIO()
        wb.save(buf)
        buf.seek(0)
        return Response(
            content=buf.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=EyeReach_Inventory_Template.xlsx"}
        )

@router.post("/products/bulk-upload")
async def bulk_upload_frames(
    file: UploadFile = File(...),
    dry_run: bool = Query(False),
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying shop inventory.")
    filename = file.filename.lower()
    contents = await file.read()
    
    rows = []
    if filename.endswith(".csv"):
        text = contents.decode("utf-8-sig", errors="ignore")
        reader = csv.reader(io.StringIO(text))
        rows = list(reader)
    elif filename.endswith(".xlsx"):
        wb = openpyxl.load_workbook(io.BytesIO(contents))
        ws = wb.active
        for r in ws.iter_rows(values_only=True):
            rows.append(list(r))
    else:
        raise HTTPException(status_code=400, detail="Invalid file format. Please upload a .csv or .xlsx file.")

    if not rows or len(rows) < 2:
        raise HTTPException(status_code=400, detail="Uploaded file is empty or missing data rows.")

    raw_headers = [str(c or "").strip() for c in rows[0]]
    data_rows = rows[1:]

    def norm(s):
        return re.sub(r'[^a-z0-9]', '', str(s or '').lower())

    norm_headers = [norm(h) for h in raw_headers]

    col_map = {}
    for i, nh in enumerate(norm_headers):
        for field, valid_tokens in HEADER_MAPPINGS.items():
            if nh in valid_tokens and field not in col_map:
                col_map[field] = i
                break

    # Positional fallback ONLY if standard 14 template columns were provided
    if len(col_map) < 4 and len(raw_headers) >= 14:
        for idx, fld in enumerate(STANDARD_14_EXACT):
            col_map.setdefault(fld, idx)

    # Verify mandatory columns
    missing_cols = []
    if 'brand' not in col_map:
        missing_cols.append("Brand Name")
    if 'name' not in col_map:
        missing_cols.append("Product Name")
    if 'pid' not in col_map:
        missing_cols.append("Frame Model")
    if 'price' not in col_map:
        missing_cols.append("Price")

    if missing_cols:
        raise HTTPException(
            status_code=400,
            detail=f"Required column(s) missing from header: {', '.join(missing_cols)}. Please use the 14 verified headers from the template."
        )

    existing_pids = set(
        r[0] for r in db.query(Product.product_id).filter(Product.shop_id == current_shop.id).all()
    )

    imported_products = []
    preview_rows = []
    errors = []
    seen_in_batch = set()

    for row_num, row in enumerate(data_rows, start=2):
        if not any(str(c or '').strip() for c in row):
            continue

        def get_val(key, default=""):
            idx = col_map.get(key)
            if idx is not None and idx < len(row):
                v = row[idx]
                if v is not None:
                    s = str(v).strip()
                    if s != "":
                        return s
            return default

        brand = get_val('brand')
        name = get_val('name')
        pid = get_val('pid')
        raw_price = get_val('price')
        raw_cost_price = get_val('cost_price', '')
        raw_stock = get_val('stock', '1')
        material = get_val('material', 'Acetate')
        color = get_val('color', 'Black')
        shape = get_val('shape', 'Round')
        dimensions = get_val('dimensions', '')
        desc = get_val('description', '')
        image_ref = get_val('image', '')
        frame_type = get_val('frame_type', 'Full Rim')
        gender = get_val('gender', 'Unisex')
        category_val = get_val('category', '') or gender or 'Unisex'

        # Row validations
        if not brand:
            errors.append({"row": row_num, "error": "Missing required 'Brand Name'."})
            continue

        if not name:
            errors.append({"row": row_num, "error": f"Missing required 'Product Name' for row {row_num}."})
            continue

        if not pid:
            errors.append({"row": row_num, "error": f"Missing required 'Frame Model' for '{name}'."})
            continue

        if pid in seen_in_batch:
            errors.append({"row": row_num, "error": f"Duplicate Frame Model '{pid}' appears multiple times in upload file."})
            continue

        if pid in existing_pids:
            errors.append({"row": row_num, "error": f"Frame Model '{pid}' already exists in your optical store inventory."})
            continue

        if not raw_price:
            errors.append({"row": row_num, "error": f"Missing Price for Frame Model '{pid}'."})
            continue

        try:
            clean_p = str(raw_price).replace("₹", "").replace("$", "").replace(",", "").strip()
            price_val = float(clean_p)
            if price_val < 0:
                errors.append({"row": row_num, "error": f"Price cannot be negative for Frame Model '{pid}'."})
                continue
        except Exception:
            errors.append({"row": row_num, "error": f"Invalid price format '{raw_price}' for Frame Model '{pid}'. Must be a valid numeric price."})
            continue

        try:
            clean_s = str(raw_stock).replace(",", "").strip()
            stock_val = int(float(clean_s))
            if stock_val < 0:
                errors.append({"row": row_num, "error": f"Stock Quantity cannot be negative for Frame Model '{pid}'."})
                continue
        except Exception:
            errors.append({"row": row_num, "error": f"Invalid Stock Quantity '{raw_stock}' for Frame Model '{pid}'. Must be an integer."})
            continue

        # Dimension parsing & preservation
        def parse_dim(key):
            raw_v = get_val(key)
            if raw_v:
                try:
                    clean_v = re.sub(r'[^0-9.]', '', str(raw_v))
                    if clean_v:
                        return float(clean_v)
                except Exception:
                    pass
            return None

        lw = parse_dim('lens_w')
        bw = parse_dim('bridge_w')
        tl = parse_dim('temple_l')

        # If individual mm are missing but Frame Dimensions string is present (e.g. "50-18-140")
        if (lw is None or bw is None or tl is None) and dimensions:
            dim_parts = re.findall(r'\d+', str(dimensions))
            if len(dim_parts) >= 3:
                if lw is None:
                    lw = float(dim_parts[0])
                if bw is None:
                    bw = float(dim_parts[1])
                if tl is None:
                    tl = float(dim_parts[2])

        # If individual mm are present but Frame Dimensions is empty
        if not dimensions and lw and bw and tl:
            dimensions = f"{int(lw)}-{int(bw)}-{int(tl)}"
        elif not dimensions:
            dimensions = f"{int(lw or 50)}-{int(bw or 18)}-{int(tl or 140)}"

        fw = (2 * lw + bw) if (lw and bw) else 135.0

        if not desc:
            desc = f"{brand} {name} - Premium {shape} spectacles in {material} {color}."

        front_img = image_ref
        if not front_img:
            front_img = "/frames/kaggle/0_mt6960_0.png"
        side_img = front_img
        angled_img = front_img

        cost_val = round(price_val * 0.58, 2)
        if raw_cost_price:
            try:
                clean_cp = str(raw_cost_price).replace("₹", "").replace("$", "").replace(",", "").strip()
                parsed_cp = float(clean_cp)
                if parsed_cp >= 0:
                    cost_val = parsed_cp
            except Exception:
                errors.append({"row": row_num, "error": f"Invalid Cost Price '{raw_cost_price}' for Frame Model '{pid}'."})
                continue

        p = Product(
            product_id=pid,
            shop_id=current_shop.id,
            brand=brand,
            name=name,
            category=category_val,
            shape=shape,
            material=material,
            color=color,
            frame_type=frame_type,
            size=dimensions,
            lens_width_mm=lw,
            bridge_width_mm=bw,
            temple_length_mm=tl,
            frame_width_mm=fw,
            price=price_val,
            cost_price=cost_val,
            stock_quantity=stock_val,
            gender_category=gender,
            description=desc,
            front_image=front_img,
            side_image=side_img,
            angled_image=angled_img,
            view_count=0,
            selection_count=0,
            is_sample_demo=False,
            is_active=True
        )
        imported_products.append(p)
        preview_rows.append({
            "row": row_num,
            "product_id": pid,
            "brand": brand,
            "name": name,
            "category": category_val,
            "shape": shape,
            "material": material,
            "color": color,
            "size": dimensions,
            "cost_price": cost_val,
            "price": price_val,
            "stock_quantity": stock_val
        })
        seen_in_batch.add(pid)
        existing_pids.add(pid)

    if dry_run:
        return {
            "status": "preview",
            "total_rows_processed": len(preview_rows) + len(errors),
            "valid_count": len(preview_rows),
            "error_count": len(errors),
            "preview_rows": preview_rows,
            "errors": errors,
            "message": f"Preview ready: {len(preview_rows)} valid frame(s) and {len(errors)} validation issue(s)."
        }

    if imported_products:
        db.add_all(imported_products)
        db.commit()
        for p in imported_products:
            db.refresh(p)

    return {
        "status": "success" if imported_products else "error",
        "total_rows_processed": len(imported_products) + len(errors),
        "imported_count": len(imported_products),
        "error_count": len(errors),
        "preview_rows": preview_rows,
        "errors": errors,
        "message": f"Successfully imported {len(imported_products)} frames into your inventory." if imported_products else "No frames were imported. Please check row validation errors below."
    }

# ----------------- ORDERS & CUSTOMERS VIEW -----------------

@router.get("/orders")
def list_shop_orders(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from viewing shop commercial orders.")
    orders = (
        db.query(Order)
        .options(joinedload(Order.product), joinedload(Order.customer))
        .filter(Order.shop_id == current_shop.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    # Preload CustomerRequirement and Appointment rows for this shop in 2 bulk queries (eliminates N+1 queries)
    all_reqs = (
        db.query(CustomerRequirement)
        .filter(CustomerRequirement.target_shop_id == current_shop.id)
        .order_by(CustomerRequirement.created_at.desc())
        .all()
    )
    reqs_by_cust = {}
    for cr in all_reqs:
        reqs_by_cust.setdefault(cr.customer_id, []).append(cr)

    all_shop_appts = (
        db.query(Appointment)
        .filter(Appointment.shop_id == current_shop.id)
        .order_by(Appointment.created_at.desc())
        .all()
    )
    appts_by_phone = {}
    appts_by_email = {}
    for ap in all_shop_appts:
        if ap.mobile_number and ap.mobile_number not in appts_by_phone:
            appts_by_phone[ap.mobile_number] = ap
        if ap.email and ap.email not in appts_by_email:
            appts_by_email[ap.email] = ap

    order_items = []
    for o in orders:
        candidate_reqs = reqs_by_cust.get(o.customer_id, [])

        req = None
        for cr in candidate_reqs:
            if cr.selected_cart_product_ids_json:
                try:
                    p_ids = json.loads(cr.selected_cart_product_ids_json)
                    if isinstance(p_ids, list) and (o.product_id in p_ids or str(o.product_id) in [str(x) for x in p_ids]):
                        req = cr
                        break
                except Exception:
                    pass
        if not req and candidate_reqs:
            req = candidate_reqs[0]

        appt = appts_by_phone.get(o.customer_phone) or appts_by_email.get(o.customer_email)

        # Vision test date & time (prioritize order notes specific to this product)
        v_date = None
        v_time = None
        is_vt_req = o.is_vision_test_required
        if o.notes and "[Vision Test:" in o.notes:
            is_vt_req = True
            try:
                vt_m = re.search(r"\[Vision Test:\s*([^\]]+)\]", o.notes)
                if vt_m:
                    val = vt_m.group(1).strip()
                    if " at " in val:
                        v_date, v_time = val.split(" at ")[0].strip(), val.split(" at ")[1].strip()
                    elif val != "Required":
                        v_date = val
            except Exception:
                pass
        elif is_vt_req:
            v_date = (req.preferred_test_date if req else None) or (appt.appointment_date if appt else None)
            v_time = (req.preferred_test_time if req else None) or (appt.appointment_time if appt else None)

        # Glasses purpose (prioritize order notes specific to this product)
        purpose = ""
        if o.notes and "[Purpose:" in o.notes:
            try:
                p_m = re.search(r"\[Purpose:\s*([^\]]+)\]", o.notes)
                if p_m:
                    purpose = p_m.group(1).strip()
            except Exception:
                pass
        if not purpose and req and req.selected_purposes_json:
            try:
                p_data = json.loads(req.selected_purposes_json)
                if isinstance(p_data, dict):
                    purpose = ", ".join(p_data.get("purposes", []))
                elif isinstance(p_data, list):
                    purpose = ", ".join(p_data)
            except Exception:
                purpose = str(req.selected_purposes_json)
        if not purpose:
            purpose = "Standard / Daily use"

        # Recent prescription status (prioritize order notes specific to this product)
        has_recent_rx = "Not specified"
        if o.notes and "[Recent Rx:" in o.notes:
            try:
                r_m = re.search(r"\[Recent Rx:\s*([^\]]+)\]", o.notes)
                if r_m:
                    has_recent_rx = r_m.group(1).strip()
            except Exception:
                pass
        if has_recent_rx == "Not specified" and req:
            if req.prescription_date:
                has_recent_rx = req.prescription_date
            elif req.existing_prescription_status == "yes_existing":
                has_recent_rx = "Yes (within 3 months)"
            elif req.existing_prescription_status in ["no_prescription", "no_old", "older_unsure"]:
                has_recent_rx = "No (Vision test requested)"
        elif has_recent_rx == "Not specified":
            if o.has_prescription or o.prescription_url or o.prescription_text:
                has_recent_rx = "Yes (within 3 months)"
            elif o.is_vision_test_required or v_date:
                has_recent_rx = "No (Vision test requested)"

        # Prescription text / details
        rx_dict = None
        raw_rx_text = o.prescription_text or (req.manual_prescription_json if req else None)
        if raw_rx_text:
            try:
                rx_dict = json.loads(raw_rx_text) if isinstance(raw_rx_text, str) and (raw_rx_text.startswith("{") or raw_rx_text.startswith("[")) else {"raw": raw_rx_text}
            except Exception:
                rx_dict = {"raw": raw_rx_text}

        rx_file_url = o.prescription_url or (req.prescription_file_url if req else None)

        # Customer notes
        extra_notes = ""
        if o.notes and "[Notes:" in o.notes:
            try:
                n_m = re.search(r"\[Notes:\s*([^\]]+)\]", o.notes)
                if n_m:
                    extra_notes = n_m.group(1).strip()
            except Exception:
                pass
        if not extra_notes and req and req.doctor_verification_notes:
            extra_notes = req.doctor_verification_notes

        order_items.append({
            "id": o.id,
            "order_number": o.order_number,
            "customer_id": o.customer_id,
            "customer_name": o.customer_name,
            "customer_phone": o.customer_phone,
            "customer_email": o.customer_email,
            "customer_address": o.customer_address or (o.customer.address if o.customer else None),
            "product_id": o.product_id,
            "product_code": o.product_code,
            "product_name": o.product_name,
            "product_image": o.product.front_image if o.product else None,
            "brand": o.product.brand if o.product else "EyeReach",
            "frame_model": o.product.product_id if o.product else o.product_code,
            "color": o.product.color if o.product else "Standard",
            "material": o.product.material if o.product else "Acetate",
            "dimensions": f"{int(o.product.lens_width_mm or 50)}-{int(o.product.bridge_width_mm or 18)}-{int(o.product.temple_length_mm or 140)} mm" if (o.product and o.product.lens_width_mm) else (o.product.size if o.product else "Standard (50-18-140 mm)"),
            "quantity": o.quantity,
            "unit_price": o.unit_price,
            "total_amount": o.total_amount,
            "payment_status": o.payment_status or ("Paid (Online)" if o.status in ["Confirmed", "Order Accepted", "Preparing Lenses", "Preparing Frames", "Ready for Dispatch", "Dispatched", "Out for Delivery", "Delivered", "Completed"] else "Pending / Cash on Delivery"),
            "payment_method": o.payment_method or "Cash on Delivery",
            "transaction_id": o.transaction_id,
            "status": o.status,
            "rejection_reason": o.rejection_reason,
            "has_prescription": o.has_prescription or bool(rx_file_url) or bool(rx_dict),
            "prescription_url": rx_file_url,
            "prescription_text": str(raw_rx_text) if raw_rx_text else None,
            "prescription_details": rx_dict,
            "is_home_trial": o.is_home_trial,
            "is_vision_test_required": is_vt_req,
            "vision_test_date": v_date,
            "vision_test_time": v_time,
            "has_recent_prescription": has_recent_rx,
            "glasses_purpose": purpose,
            "customer_notes": extra_notes,
            "notes": o.notes,
            "is_direct_purchase": (not bool(is_vt_req)) and (not bool(o.is_home_trial)),
            "status_history": unpack_status_history(o.status_history_json),
            "created_at": o.created_at.strftime("%d %b %Y, %I:%M %p") if o.created_at else ""
        })

    return order_items

@router.patch("/orders/{id}/status")
def update_order_status(id: int, req: OrderStatusUpdate, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from modifying customer orders.")
    order = db.query(Order).filter(Order.id == id, Order.shop_id == current_shop.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    prev_status = (order.status or "").lower()
    raw_status = (req.status or "").strip()
    stage_map = {
        "confirmed": "Order Accepted",
        "order accepted": "Order Accepted",
        "accepted": "Order Accepted",
        "preparing lenses": "Preparing Frames",
        "preparing frames": "Preparing Frames",
        "preparing": "Preparing Frames",
        "ready for dispatch": "Ready for Dispatch",
        "dispatched": "Dispatched",
        "shipped": "Dispatched",
        "out for delivery": "Out for Delivery",
        "delivered": "Delivered",
        "completed": "Delivered",
        "received": "Delivered",
        "rejected": "Rejected",
        "cancelled": "Cancelled",
    }
    next_status = stage_map.get(raw_status.lower(), raw_status)
    order.status = next_status
    order.status_history_json = append_status_history(order.status_history_json, next_status)
    if req.rejection_reason:
        order.rejection_reason = req.rejection_reason.strip()

    # Restore product stock if transitioning from an active order to Rejected/Cancelled
    if next_status.lower() in ("rejected", "cancelled") and prev_status not in ("rejected", "cancelled"):
        prod = db.query(Product).filter(Product.id == order.product_id).first()
        if prod:
            prod.stock_quantity = int(prod.stock_quantity or 0) + int(order.quantity or 1)

    # Automatically notify customer of order progression
    if order.customer_id:
        ns_lower = next_status.lower()
        status_msg = f"Your order #{order.order_number} for '{order.product_name}' status updated to '{order.status}'."
        if ns_lower == "rejected" and req.rejection_reason:
            status_msg = f"Your order #{order.order_number} was rejected by {current_shop.shop_name}. Reason: {req.rejection_reason}."
        elif ns_lower in ("confirmed", "order accepted"):
            status_msg = f"Your order #{order.order_number} for '{order.product_name}' has been accepted by {current_shop.shop_name} and is queued for frame preparation."
        elif ns_lower in ("preparing lenses", "preparing frames", "preparing"):
            status_msg = f"The optical workshop at {current_shop.shop_name} has begun preparing frames & lenses for order #{order.order_number}."
        elif ns_lower == "ready for dispatch":
            status_msg = f"Order #{order.order_number} is quality-checked and Ready for Dispatch from {current_shop.shop_name}."
        elif ns_lower == "dispatched":
            status_msg = f"Order #{order.order_number} has been dispatched by {current_shop.shop_name} and is on its way!"
        elif ns_lower == "out for delivery":
            status_msg = f"Order #{order.order_number} is Out for Delivery today to your address!"
        elif ns_lower == "delivered":
            status_msg = f"Order #{order.order_number} has been delivered to your address. Thank you for choosing {current_shop.shop_name}!"

        notif = CustomerNotification(
            customer_id=order.customer_id,
            shop_id=current_shop.id,
            title=f"Order {order.status}",
            message=status_msg,
            notification_type="order",
            reference_id=order.order_number
        )
        db.add(notif)

    db.commit()
    return {
        "status": "success",
        "message": f"Order status updated to '{order.status}'.",
        "order_status": order.status,
        "rejection_reason": order.rejection_reason,
        "status_history": unpack_status_history(order.status_history_json)
    }

@router.get("/customers")
def list_shop_customers(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Optometrist accounts are restricted from accessing customer database.")
    
    # Requirement 9 - Strict Data & Access Control:
    # Shop Owners can only access customers who have placed orders or booked appointments with their specific shop.
    ordered_cust_ids = {r[0] for r in db.query(Order.customer_id).filter(Order.shop_id == current_shop.id, Order.customer_id != None).all()}
    
    shop_order_phones = {r[0].strip() for r in db.query(Order.customer_phone).filter(Order.shop_id == current_shop.id, Order.customer_phone != None).all() if r[0]}
    shop_appt_phones = {r[0].strip() for r in db.query(Appointment.mobile_number).filter(Appointment.shop_id == current_shop.id, Appointment.mobile_number != None).all() if r[0]}
    all_shop_phones = shop_order_phones | shop_appt_phones

    shop_order_emails = {r[0].strip().lower() for r in db.query(Order.customer_email).filter(Order.shop_id == current_shop.id, Order.customer_email != None).all() if r[0]}
    shop_appt_emails = {r[0].strip().lower() for r in db.query(Appointment.email).filter(Appointment.shop_id == current_shop.id, Appointment.email != None).all() if r[0]}
    all_shop_emails = shop_order_emails | shop_appt_emails

    customers = db.query(Customer).filter(
        (Customer.id.in_(ordered_cust_ids)) |
        (Customer.mobile.in_(all_shop_phones)) |
        (Customer.email.in_(all_shop_emails))
    ).order_by(Customer.created_at.desc()).all()
    
    return [
        {
            "id": c.id,
            "name": c.name,
            "mobile": c.mobile,
            "email": c.email,
            "address": c.address,
            "face_shape": c.face_shape or "Not scanned",
            "ipd_mm": c.ipd_mm,
            "skin_tone": c.skin_tone,
            "undertone": c.undertone,
            "created_at": c.created_at.strftime("%d %b %Y") if c.created_at else ""
        }
        for c in customers
    ]

# ----------------- REAL FRAMES GALLERY & VIEW TRACKING -----------------

@router.get("/real-frames-gallery")
def get_real_frames_gallery():
    """Returns real transparent spectacle frame photos from the catalog for owner frame addition/editing."""
    kaggle_dir = os.path.join(os.path.dirname(__file__), "..", "..", "..", "frontend", "public", "frames", "kaggle")
    if not os.path.exists(kaggle_dir):
        return {"status": "success", "images": [], "total": 0}
    files = sorted([f for f in os.listdir(kaggle_dir) if f.endswith(".png")])
    return {
        "status": "success",
        "images": [f"/frames/kaggle/{f}" for f in files[:80]],
        "total": len(files)
    }

@router.post("/products/{id}/view")
def track_product_view(id: int, db: Session = Depends(get_db)):
    """Records a customer view event for a frame, incrementing actual view counts."""
    prod = db.query(Product).filter(Product.id == id).first()
    if prod:
        prod.view_count = (prod.view_count or 0) + 1
        db.commit()
        return {"status": "success", "product_id": prod.product_id, "view_count": prod.view_count}
    return {"status": "not_found", "view_count": 0}

# ----------------- DOCTOR MANAGEMENT FOR OPTICAL STORE OWNERS -----------------

class DoctorCreateRequest(BaseModel):
    name: str
    email: str
    mobile: str
    password: str
    specialization: str = "Consultant Optometrist"
    qualification: str = "B.Optom / M.Optom"
    registration_number: Optional[str] = None
    profile_photo: Optional[str] = None
    available_days: Optional[str] = "Mon,Tue,Wed,Thu,Fri,Sat"
    available_hours: Optional[str] = "09:00 AM - 06:00 PM"
    is_available: Optional[bool] = True
    is_active: Optional[bool] = True

class AppointmentAssignRequest(BaseModel):
    doctor_id: int

@router.get("/doctors")
def list_shop_doctors(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """List all optometrists linked to this optical store."""
    docs = db.query(Doctor).filter(
        (Doctor.shop_id == current_shop.id) | (Doctor.shop_id == None if current_shop.id == 1 else False)
    ).all()
    return {
        "status": "success",
        "doctors": [
            {
                "id": d.id,
                "name": d.name,
                "email": d.email,
                "mobile": d.mobile,
                "profile_photo": d.profile_photo,
                "specialization": d.specialization,
                "qualification": d.qualification,
                "registration_number": d.registration_number,
                "available_days": d.available_days or "Mon,Tue,Wed,Thu,Fri,Sat",
                "available_hours": d.available_hours or "09:00 AM - 06:00 PM",
                "is_available": d.is_available if d.is_available is not None else True,
                "is_active": d.is_active if d.is_active is not None else True,
                "created_at": d.created_at.strftime("%d %b %Y") if d.created_at else ""
            }
            for d in docs
        ]
    }

@router.post("/doctors")
def add_shop_doctor(req: DoctorCreateRequest, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """Allow optical shop owner to link a new optometrist."""
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Only the optical shop owner can manage optometrists.")
    existing = db.query(Doctor).filter(Doctor.email == req.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="An optometrist with this email is already registered.")

    new_doc = Doctor(
        name=req.name.strip(),
        email=req.email.lower().strip(),
        mobile=req.mobile.strip(),
        specialization=req.specialization.strip(),
        qualification=req.qualification.strip(),
        registration_number=req.registration_number.strip() if req.registration_number else None,
        profile_photo=req.profile_photo.strip() if req.profile_photo else None,
        available_days=req.available_days.strip() if req.available_days else "Mon,Tue,Wed,Thu,Fri,Sat",
        available_hours=req.available_hours.strip() if req.available_hours else "09:00 AM - 06:00 PM",
        is_available=req.is_available if req.is_available is not None else True,
        is_active=req.is_active if req.is_active is not None else True,
        password_hash=hash_password(req.password),
        shop_id=current_shop.id
    )
    db.add(new_doc)
    db.commit()
    db.refresh(new_doc)
    return {
        "status": "success",
        "message": f"Optometrist '{new_doc.name}' linked to {current_shop.shop_name} successfully.",
        "doctor": {
            "id": new_doc.id,
            "name": new_doc.name,
            "email": new_doc.email,
            "mobile": new_doc.mobile,
            "profile_photo": new_doc.profile_photo,
            "specialization": new_doc.specialization,
            "qualification": new_doc.qualification,
            "registration_number": new_doc.registration_number,
            "available_days": new_doc.available_days,
            "available_hours": new_doc.available_hours,
            "is_available": new_doc.is_available,
            "is_active": new_doc.is_active
        }
    }

@router.post("/optometrists")
def add_shop_optometrist(req: DoctorCreateRequest, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    return add_shop_doctor(req, current_shop, db)

@router.put("/appointments/{id}/assign")
def assign_appointment_doctor(id: int, req: AppointmentAssignRequest, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """Owner assigns/reassigns an appointment to a linked doctor."""
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Only optical store owners can assign optometrists.")
    appt = db.query(Appointment).filter(Appointment.id == id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    doc = db.query(Doctor).filter(Doctor.id == req.doctor_id, Doctor.is_active == True).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Doctor not found or inactive.")
    appt.doctor_id = doc.id
    db.commit()
    db.refresh(appt)
    return {
        "status": "success",
        "message": f"Appointment {appt.appointment_id} assigned to {doc.name}.",
        "doctor_name": doc.name,
        "doctor_id": doc.id
    }

# ----------------- CUSTOMER FRAME PREFERENCES (AGGREGATE DEMAND ANALYTICS) -----------------

@router.get("/customer-frame-preferences")
def get_customer_frame_preferences(db: Session = Depends(get_db)):
    """
    Returns actual customer frame preference intelligence for optical store owners.
    Calculates MOST VIEWED and MOST SELECTED separately from real database records.
    """
    total_views = db.query(func.sum(Product.view_count)).filter(Product.is_active == True).scalar() or 0
    total_selections = db.query(func.sum(Product.selection_count)).filter(Product.is_active == True).scalar() or 0
    unique_customers = db.query(func.count(Customer.id)).scalar() or 0

    # 1. Most Viewed Frames (ranked strictly by views)
    viewed_query = db.query(Product).filter(
        Product.is_active == True
    ).order_by(Product.view_count.desc()).limit(8).all()

    most_viewed_frames = [
        {
            "id": p.id,
            "product_id": p.product_id,
            "name": p.name,
            "brand": p.brand,
            "shape": p.shape,
            "color": p.color,
            "front_image": p.front_image,
            "price": p.price,
            "views_count": p.view_count or 0,
            "selections_count": p.selection_count or 0,
            "view_share": round(((p.view_count or 0) / max(1, total_views) * 100), 1)
        }
        for p in viewed_query
    ]

    # 2. Most Selected Frames (ranked strictly by customer selections/likes)
    selected_query = db.query(Product).filter(
        Product.is_active == True
    ).order_by(Product.selection_count.desc()).limit(8).all()

    most_selected_frames = [
        {
            "id": p.id,
            "product_id": p.product_id,
            "name": p.name,
            "brand": p.brand,
            "shape": p.shape,
            "color": p.color,
            "front_image": p.front_image,
            "price": p.price,
            "selections_count": p.selection_count or 0,
            "views_count": p.view_count or 0,
            "conversion_rate": round(((p.selection_count or 0) / max(1, p.view_count or 1) * 100), 1),
            "selection_share": round(((p.selection_count or 0) / max(1, total_selections) * 100), 1)
        }
        for p in selected_query
    ]

    # 3. Most Preferred Frame Shapes
    shape_rows = db.query(
        Product.shape,
        func.sum(Product.selection_count).label("total_sel"),
        func.sum(Product.view_count).label("total_v")
    ).filter(Product.is_active == True).group_by(Product.shape).order_by(func.sum(Product.selection_count).desc()).all()

    most_preferred_shapes = [
        {
            "shape": s.shape or "Classic",
            "selections_count": int(s.total_sel or 0),
            "views_count": int(s.total_v or 0),
            "percentage": round(((s.total_sel or 0) / max(1, total_selections) * 100), 1)
        }
        for s in shape_rows if s.shape
    ]

    # 4. Most Preferred Frame Colours
    color_rows = db.query(
        Product.color,
        func.sum(Product.selection_count).label("total_sel"),
        func.sum(Product.view_count).label("total_v")
    ).filter(Product.is_active == True).group_by(Product.color).order_by(func.sum(Product.selection_count).desc()).all()

    most_preferred_colors = [
        {
            "color": c.color or "Black",
            "selections_count": int(c.total_sel or 0),
            "views_count": int(c.total_v or 0),
            "percentage": round(((c.total_sel or 0) / max(1, total_selections) * 100), 1)
        }
        for c in color_rows if c.color
    ]

    # Actionable smart stock recommendation
    top_shape = most_preferred_shapes[0]["shape"] if most_preferred_shapes else "Round"
    top_color = most_preferred_colors[0]["color"] if most_preferred_colors else "Black"
    top_selected = most_selected_frames[0]["name"] if most_selected_frames else "Classic Round"
    top_viewed = most_viewed_frames[0]["name"] if most_viewed_frames else "Classic Round"

    smart_rec = (
        f"Actual demand analytics show '{top_selected}' leads customer selections ({most_selected_frames[0]['selections_count'] if most_selected_frames else 0} selections), "
        f"while '{top_viewed}' receives highest customer curiosity ({most_viewed_frames[0]['views_count'] if most_viewed_frames else 0} views). "
        f"Most preferred frame geometry is '{top_shape}' with '{top_color}' coloration. Maintain prioritized stock in these models."
    )

    return {
        "status": "success",
        "total_views": total_views,
        "total_selections": total_selections,
        "unique_customers": unique_customers,
        "most_viewed_frames": most_viewed_frames,
        "most_selected_frames": most_selected_frames,
        "most_preferred_shapes": most_preferred_shapes,
        "most_preferred_colors": most_preferred_colors,
        "smart_recommendation": smart_rec,
        "privacy_notice": "Customer privacy protected. All preference insights are presented as anonymized aggregate metrics only with zero customer personal data."
    }

@router.get("/home-appointments")
def list_shop_home_appointments(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """
    List customer Home Visit Appointments for this optical shop with selected frames for doorstep trial.
    Helps representatives and optical stores prepare trial frames and vision kits in advance.
    """
    appts = db.query(Appointment).filter(
        (Appointment.shop_id == current_shop.id) | ((Appointment.shop_id == None) if current_shop.id == 1 else False),
        Appointment.appointment_type == "home_testing"
    ).order_by(Appointment.id.desc()).all()
    
    results = []
    for a in appts:
        frames = []
        if a.selected_frames_json:
            try:
                frames = json.loads(a.selected_frames_json)
            except Exception:
                frames = []
        rx_data = None
        if a.prescription_data_json:
            try:
                rx_data = json.loads(a.prescription_data_json)
            except Exception:
                rx_data = None
        results.append({
            "id": a.id,
            "appointment_id": a.appointment_id,
            "customer_id": a.customer_id,
            "shop_id": a.shop_id,
            "full_name": a.full_name,
            "mobile_number": a.mobile_number,
            "email": a.email,
            "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time,
            "home_address": a.home_address,
            "purpose": a.purpose,
            "service_type": a.service_type,
            "additional_message": a.additional_message,
            "status": a.status,
            "visit_status": a.visit_status or a.status,
            "payment_status": a.payment_status or "Pending",
            "consultation_fee": float(a.consultation_fee if a.consultation_fee is not None else 299.0),
            "status_history": unpack_status_history(a.status_history_json, a.visit_status or a.status, a.created_at),
            "has_prescription": a.has_prescription,
            "prescription_file": a.prescription_file,
            "prescription_data": rx_data,
            "created_at": a.created_at.strftime("%d %b %Y, %I:%M %p") if a.created_at else "",
            "face_shape": a.face_shape,
            "ipd_mm": a.ipd_mm,
            "doctor_id": a.doctor_id,
            "doctor_name": a.doctor.name if a.doctor else None,
            "doctor_notes": a.doctor_notes,
            "selected_frames": frames,
            "selected_frames_count": len(frames)
        })
    return results

@router.get("/customer-requirements")
def list_shop_customer_requirements(
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    List all customer eyewear requirements submitted to this optical shop.
    Allows shop owners to review customer purposes, follow-up answers, confirmed prescription values,
    and recommended lenses.
    """
    reqs = db.query(CustomerRequirement).filter(
        CustomerRequirement.target_shop_id == current_shop.id
    ).order_by(CustomerRequirement.created_at.desc()).all()

    results = []
    for r in reqs:
        cust = db.query(Customer).filter(Customer.id == r.customer_id).first()
        purposes_data = {}
        if r.selected_purposes_json:
            try:
                parsed = json.loads(r.selected_purposes_json)
                if isinstance(parsed, dict):
                    purposes_data = parsed
                else:
                    purposes_data = {"purposes": parsed, "followups": {}}
            except Exception:
                purposes_data = {"purposes": [r.selected_purposes_json], "followups": {}}

        manual_rx = None
        if r.manual_prescription_json:
            try:
                manual_rx = json.loads(r.manual_prescription_json)
            except Exception:
                manual_rx = None

        frame_ids = []
        if r.selected_cart_product_ids_json:
            try:
                frame_ids = json.loads(r.selected_cart_product_ids_json)
            except Exception:
                frame_ids = []

        frames = []
        if frame_ids:
            frames = db.query(Product).filter(Product.id.in_(frame_ids)).all()

        results.append({
            "id": r.id,
            "customer_id": r.customer_id,
            "customer_name": cust.name if cust else "Customer",
            "customer_mobile": cust.mobile if cust else "",
            "customer_email": cust.email if cust else "",
            "purposes": purposes_data.get("purposes", []),
            "purpose_followups": purposes_data.get("followups", {}),
            "service_choice": purposes_data.get("service_choice", "frames_with_rx"),
            "prescription_status": r.existing_prescription_status,
            "prescription_date": r.prescription_date,
            "prescription_entry_type": r.prescription_entry_type,
            "prescription_file_url": r.prescription_file_url,
            "confirmed_prescription": manual_rx,
            "raw_ocr": json.loads(r.raw_ocr_json) if r.raw_ocr_json else None,
            "ocr_quality": json.loads(r.ocr_quality_json) if r.ocr_quality_json else None,
            "ocr_status": r.ocr_status or ("Extracted" if r.raw_ocr_json else "Pending"),
            "is_confirmed_by_customer": bool(r.is_confirmed_by_customer),
            "customer_confirmed_at": r.customer_confirmed_at.strftime("%d %b %Y, %I:%M %p") if r.customer_confirmed_at else None,
            "verification_status": r.verification_status or "Awaiting Customer Confirmation",
            "verified_by_doctor_id": r.verified_by_doctor_id,
            "verified_by_doctor_name": r.verified_by_doctor_name,
            "verified_at": r.verified_at.strftime("%d %b %Y, %I:%M %p") if r.verified_at else None,
            "doctor_verification_notes": r.doctor_verification_notes,
            "recommended_lens_id": r.recommended_lens_id,
            "recommended_lens_name": r.recommended_lens_name,
            "is_vision_test_requested": r.is_vision_test_requested,
            "preferred_test_date": r.preferred_test_date,
            "preferred_test_time": r.preferred_test_time,
            "is_frame_trial_requested": r.is_frame_trial_requested,
            "selected_frames": [
                {
                    "id": f.id,
                    "name": f.name,
                    "brand": f.brand,
                    "price": f.price,
                    "front_image": f.front_image or f.image_url
                } for f in frames
            ],
            "created_at": r.created_at.strftime("%d %b %Y, %I:%M %p") if r.created_at else "",
            "status": r.status
        })

    return results

# ----------------- HOME FRAME SELECTION MANAGEMENT -----------------

class HomeTrialStatusUpdate(BaseModel):
    status: str # 'Accepted', 'Rejected', 'Scheduled', 'In Progress', 'Final Frame Selected', 'Completed'
    rejection_reason: Optional[str] = None

class HomeTrialFinalFrameUpdate(BaseModel):
    final_selected_frame_id: str
    frame_name: Optional[str] = None

def _build_product_lookup_maps(db: Session):
    """Preload product lookup maps by numeric id and product_id code to eliminate N+1 frame queries."""
    all_prods = db.query(Product).all()
    by_id = {p.id: p for p in all_prods}
    by_code = {str(p.product_id): p for p in all_prods if p.product_id}
    return by_id, by_code


def _build_customer_lookup_maps(db: Session):
    """Preload customer lookup maps by id, last-10 phone digits, and lowercase email."""
    all_custs = db.query(Customer).all()
    by_id = {c.id: c for c in all_custs}
    by_mob10 = {}
    by_email = {}
    for c in all_custs:
        m = re.sub(r"\D", "", c.mobile or "")[-10:]
        if m and m not in by_mob10:
            by_mob10[m] = c
        em = (c.email or "").strip().lower()
        if em and em not in by_email:
            by_email[em] = c
    return by_id, by_mob10, by_email


def helper_enrich_frame(f_dict_or_id, db: Session, prod_by_id: dict = None, prod_by_code: dict = None):
    pid = None
    fallback_name = "Optical Frame"
    fallback_brand = "EyeReach"
    fallback_img = "/frames/frame_001.svg"
    fallback_price = 1999.0
    fallback_color = "Black"
    fallback_mat = "Acetate"
    fallback_shape = "Classic"
    fallback_dims = "50-18-140 mm"

    if isinstance(f_dict_or_id, dict):
        pid = f_dict_or_id.get("product_id") or f_dict_or_id.get("id")
        fallback_name = f_dict_or_id.get("name") or fallback_name
        fallback_brand = f_dict_or_id.get("brand") or fallback_brand
        fallback_img = f_dict_or_id.get("front_image") or fallback_img
        try:
            raw_price = f_dict_or_id.get("price")
            if raw_price not in (None, "", "N/A", "Free"):
                fallback_price = float(raw_price)
        except (ValueError, TypeError):
            pass
        fallback_color = f_dict_or_id.get("color") or fallback_color
        fallback_mat = f_dict_or_id.get("material") or fallback_mat
        fallback_shape = f_dict_or_id.get("shape") or fallback_shape
    elif f_dict_or_id is not None:
        pid = str(f_dict_or_id)

    prod = None
    if pid is not None:
        pid_str = str(pid).strip()
        if prod_by_id is not None and prod_by_code is not None:
            if pid_str.isdigit():
                prod = prod_by_id.get(int(pid_str)) or prod_by_code.get(pid_str)
            else:
                prod = prod_by_code.get(pid_str)
        else:
            query = db.query(Product)
            if pid_str.isdigit():
                prod = query.filter((Product.id == int(pid_str)) | (Product.product_id == pid_str)).first()
            else:
                prod = query.filter(Product.product_id == pid_str).first()

    if prod:
        dims = f"{int(prod.lens_width_mm or 50)}-{int(prod.bridge_width_mm or 18)}-{int(prod.temple_length_mm or 140)} mm" if prod.lens_width_mm else (prod.size or "Standard (50-18-140 mm)")
        return {
            "product_id": prod.product_id,
            "id": prod.id,
            "name": prod.name,
            "brand": prod.brand,
            "front_image": prod.front_image or "/frames/frame_001.svg",
            "color": prod.color or "Black",
            "material": prod.material or "Acetate",
            "shape": prod.shape or "Round",
            "price": prod.price,
            "dimensions": dims,
            "lens_width_mm": prod.lens_width_mm,
            "bridge_width_mm": prod.bridge_width_mm,
            "temple_length_mm": prod.temple_length_mm,
            "stock_quantity": prod.stock_quantity if prod.stock_quantity is not None else 10,
            "in_stock": (prod.stock_quantity or 0) > 0
        }
    else:
        return {
            "product_id": pid or "FR-GEN",
            "id": pid,
            "name": fallback_name,
            "brand": fallback_brand,
            "front_image": fallback_img,
            "color": fallback_color,
            "material": fallback_mat,
            "shape": fallback_shape,
            "price": fallback_price,
            "dimensions": fallback_dims,
            "lens_width_mm": 50,
            "bridge_width_mm": 18,
            "temple_length_mm": 140,
            "stock_quantity": 10,
            "in_stock": True
        }

@router.get("/home-trials")
def list_shop_home_trials(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """
    Receive and view customer home trial requests with up to 10 selected frames, customer preferences (wishlist, cart), address, requested date/time.
    Optometrists can view only their assigned home trials.
    """
    query = (
        db.query(Appointment)
        .options(joinedload(Appointment.doctor), joinedload(Appointment.shop))
        .filter(
            (Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None if current_shop.id == 1 else False),
            Appointment.appointment_type == "home_testing"
        )
    )
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        opt_id = getattr(current_shop, "_optometrist_id", None)
        query = query.filter(Appointment.doctor_id == opt_id)

    appts = query.order_by(Appointment.id.desc()).all()
    prod_by_id, prod_by_code = _build_product_lookup_maps(db)
    cust_by_id, cust_by_mob10, cust_by_email = _build_customer_lookup_maps(db)

    results = []
    for a in appts:
        raw_frames = []
        if a.selected_frames_json:
            try:
                raw_frames = json.loads(a.selected_frames_json)
            except Exception:
                raw_frames = []

        # Include if has frames or service_type relates to trial
        if raw_frames or a.service_type in ["frame_trial", "both", None]:
            clean_mob = re.sub(r"\D", "", a.mobile_number or "")[-10:]
            cust = (
                cust_by_id.get(a.customer_id)
                or (cust_by_mob10.get(clean_mob) if clean_mob else None)
                or cust_by_email.get((a.email or "").strip().lower())
            )
            selected_frames = [helper_enrich_frame(f, db, prod_by_id, prod_by_code) for f in raw_frames]
            wishlist_frames = []
            cart_frames = []

            results.append({
                "id": a.id,
                "appointment_id": a.appointment_id,
                "customer_id": a.customer_id or (cust.id if cust else None),
                "shop_id": a.shop_id,
                "shop_name": a.shop.shop_name if a.shop else current_shop.shop_name,
                "service_type": a.service_type or "frame_trial",
                "customer_name": a.full_name,
                "customer_phone": a.mobile_number,
                "customer_email": a.email,
                "customer_address": a.home_address,
                "appointment_date": a.appointment_date,
                "appointment_time": a.appointment_time,
                "purpose": a.purpose,
                "additional_message": a.additional_message,
                "visit_status": a.visit_status or a.status,
                "status": a.status,
                "payment_status": a.payment_status or "Pending",
                "consultation_fee": float(a.consultation_fee if a.consultation_fee is not None else 0.0),
                "doctor_id": a.doctor_id,
                "doctor_name": a.doctor.name if a.doctor else "Unassigned",
                "rejection_reason": a.rejection_reason,
                "final_selected_frame_id": a.final_selected_frame_id,
                "selected_frames": selected_frames,
                "selected_frames_count": len(selected_frames),
                "wishlist_frames": wishlist_frames,
                "cart_frames": cart_frames,
                "status_history": unpack_status_history(a.status_history_json),
                "created_at": a.created_at.strftime("%d %b %Y, %I:%M %p") if a.created_at else ""
            })
    return results

@router.get("/home-trials/{id}/preferences")
def get_home_trial_customer_preferences(id: int, current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    appt = db.query(Appointment).filter(
        Appointment.id == id,
        (Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None if current_shop.id == 1 else False)
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Home trial appointment not found.")

    clean_mob = appt.mobile_number[-10:] if appt.mobile_number else ""
    cust = db.query(Customer).filter((Customer.mobile.endswith(clean_mob)) | (Customer.email == appt.email)).first()

    raw_frames = []
    if appt.selected_frames_json:
        try:
            raw_frames = json.loads(appt.selected_frames_json)
        except Exception:
            raw_frames = []

    trial_frames = [helper_enrich_frame(f, db) for f in raw_frames]
    wishlist_frames = []
    cart_frames = []

    if cust:
        for p in db.query(CustomerFramePick).filter(CustomerFramePick.customer_id == cust.id).order_by(CustomerFramePick.id.desc()).all():
            wishlist_frames.append(helper_enrich_frame({
                "product_id": p.product_id,
                "name": p.name,
                "brand": p.brand,
                "front_image": p.front_image,
                "color": p.color,
                "material": p.material,
                "price": p.price
            }, db))
        for ci in db.query(CartItem).filter(CartItem.customer_id == cust.id).order_by(CartItem.id.desc()).all():
            cf = helper_enrich_frame(ci.product_id, db)
            cf["quantity"] = ci.quantity
            cf["selected_for_trial"] = ci.selected_for_trial
            cart_frames.append(cf)

    return {
        "status": "success",
        "appointment_id": appt.appointment_id,
        "customer_name": appt.full_name,
        "customer_phone": appt.mobile_number,
        "customer_address": appt.home_address,
        "appointment_date": appt.appointment_date,
        "appointment_time": appt.appointment_time,
        "trial_frames": trial_frames,
        "wishlist_frames": wishlist_frames,
        "cart_frames": cart_frames,
        "summary": {
            "trial_count": len(trial_frames),
            "wishlist_count": len(wishlist_frames),
            "cart_count": len(cart_frames)
        }
    }

def _find_customer_for_appt(db: Session, appt: Appointment) -> Optional[Customer]:
    """Resolve linked customer account by customer_id, mobile suffix, or email."""
    if appt.customer_id:
        cust = db.query(Customer).filter(Customer.id == appt.customer_id).first()
        if cust:
            return cust
    clean_mob = re.sub(r"\D", "", appt.mobile_number or "")[-10:]
    return db.query(Customer).filter(
        (Customer.mobile.endswith(clean_mob) if clean_mob else False) |
        (Customer.email == appt.email)
    ).first()


def _apply_appointment_stage(
    db: Session,
    appt: Appointment,
    raw_status: str,
    current_shop: Shop,
    rejection_reason: Optional[str] = None,
    notes: Optional[str] = None,
    notif_type: str = "vision_test"
):
    """Apply canonical 10-stage status transition, receipt sync, and customer notification."""
    raw_st = (raw_status or "").strip()
    st_low = raw_st.lower()

    if st_low == "shop accepted":
        appt.visit_status = "Shop Accepted"
        appt.status = "Shop Accepted"
        appt.status_history_json = append_status_history(appt.status_history_json, "Shop Accepted")
    elif st_low in ["optometrist assigned", "pending optometrist approval", "pending review"]:
        appt.visit_status = "Pending Optometrist Approval"
        appt.status = "Pending"
        appt.status_history_json = append_status_history(appt.status_history_json, "Optometrist Assigned", "Pending Optometrist Approval")
    elif st_low in ["approved", "accepted", "scheduled", "appointment accepted", "appointment confirmed", "confirmed"]:
        appt.visit_status = "Appointment Confirmed"
        appt.status = "Confirmed"
        appt.status_history_json = append_status_history(appt.status_history_json, "Appointment Accepted", "Appointment Confirmed")
    elif st_low in ["on the way", "optometrist on the way", "dispatched"]:
        appt.visit_status = "Optometrist On the Way"
        appt.status = "Confirmed"
        appt.status_history_json = append_status_history(appt.status_history_json, "Optometrist On the Way")
    elif st_low in ["trial in progress", "in progress", "examination in progress", "final frame selected"]:
        appt.visit_status = "Examination in Progress" if ("in progress" in st_low or "exam" in st_low) else raw_st
        appt.status = "In Progress"
        appt.status_history_json = append_status_history(appt.status_history_json, "Examination in Progress")
    elif st_low in ["completed", "examination completed"]:
        appt.visit_status = "Examination Completed"
        appt.status = "Completed"
        appt.status_history_json = append_status_history(appt.status_history_json, "Examination Completed")
    elif st_low == "rejected":
        appt.visit_status = "Rejected"
        appt.status = "Rejected"
        appt.status_history_json = append_status_history(appt.status_history_json, "Rejected")
    elif st_low == "cancelled":
        appt.visit_status = "Cancelled"
        appt.status = "Cancelled"
        appt.status_history_json = append_status_history(appt.status_history_json, "Cancelled")
    else:
        appt.visit_status = raw_st
        if st_low in ["rescheduled"]:
            appt.status = "Rescheduled"
            appt.status_history_json = append_status_history(appt.status_history_json, "Rescheduled")

    if notes:
        appt.doctor_notes = notes
    if rejection_reason:
        appt.rejection_reason = rejection_reason.strip()

    receipt = None
    if appt.status in ["Confirmed", "Completed", "Scheduled", "In Progress"] or st_low in ["approved", "accepted", "scheduled", "appointment accepted", "appointment confirmed", "confirmed", "on the way", "optometrist on the way"]:
        from .receipts import get_or_create_appointment_receipt
        receipt = get_or_create_appointment_receipt(db, appt, current_shop)

    cust = _find_customer_for_appt(db, appt)
    if cust:
        service_label = "home frame trial" if notif_type == "home_trial" else "home eye test appointment"
        msg = f"Your {service_label} #{appt.appointment_id} status has been updated to '{appt.visit_status}' by {current_shop.shop_name}."
        if st_low == "shop accepted":
            msg = f"{current_shop.shop_name} has accepted your {service_label} request (#{appt.appointment_id}) and will assign an optometrist shortly."
        elif st_low == "rejected" and appt.rejection_reason:
            msg = f"Your {service_label} #{appt.appointment_id} was declined by {current_shop.shop_name}. Reason: {appt.rejection_reason}."
        elif st_low in ["approved", "accepted", "appointment accepted", "appointment confirmed", "confirmed", "scheduled"]:
            msg = f"Your {service_label} #{appt.appointment_id} for {appt.appointment_date} at {appt.appointment_time} has been approved & confirmed by {current_shop.shop_name}."
        elif st_low in ["on the way", "optometrist on the way", "dispatched"]:
            msg = f"Your optometrist from {current_shop.shop_name} is now on the way to your address for #{appt.appointment_id}."
        elif st_low in ["in progress", "examination in progress", "trial in progress"]:
            msg = f"Your doorstep {service_label} (#{appt.appointment_id}) is currently in progress."
        elif st_low in ["completed", "examination completed"]:
            msg = f"Your doorstep {service_label} (#{appt.appointment_id}) is completed! View findings and details in your Customer Portal."
        if receipt:
            msg += f" Confirmation Receipt: {receipt.receipt_number}."

        db.add(CustomerNotification(
            customer_id=cust.id,
            shop_id=current_shop.id,
            title=f"Appointment: {appt.visit_status}",
            message=msg,
            notification_type=notif_type,
            reference_id=appt.appointment_id
        ))
    return receipt


@router.put("/home-trials/{id}/status")
def update_home_trial_status(
    id: int,
    req: HomeTrialStatusUpdate,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    appt_query = db.query(Appointment).filter(Appointment.id == id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Home trial appointment request not found.")

    receipt = _apply_appointment_stage(
        db, appt, req.status, current_shop,
        rejection_reason=req.rejection_reason,
        notif_type="home_trial"
    )
    db.commit()
    return {
        "status": "success",
        "message": f"Home trial status updated to '{appt.visit_status}'.",
        "visit_status": appt.visit_status,
        "appointment_status": appt.status,
        "receipt_number": receipt.receipt_number if receipt else None,
        "rejection_reason": appt.rejection_reason,
        "status_history": unpack_status_history(appt.status_history_json, appt.visit_status or appt.status, appt.created_at)
    }

@router.put("/home-trials/{id}/final-frame")
def record_final_frame_selection(
    id: int,
    req: HomeTrialFinalFrameUpdate,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    appt_query = db.query(Appointment).filter(Appointment.id == id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    appt.final_selected_frame_id = req.final_selected_frame_id
    appt.visit_status = "Final Frame Selected"

    clean_mob = appt.mobile_number[-10:] if appt.mobile_number else ""
    cust = db.query(Customer).filter((Customer.mobile.endswith(clean_mob)) | (Customer.email == appt.email)).first()
    if cust:
        frame_lbl = req.frame_name or req.final_selected_frame_id
        notif = CustomerNotification(
            customer_id=cust.id,
            shop_id=current_shop.id,
            title="Final Frame Selected",
            message=f"You have confirmed your preferred frame: '{frame_lbl}' from your home trial! {current_shop.shop_name} will prepare your order.",
            notification_type="home_trial",
            reference_id=appt.appointment_id
        )
        db.add(notif)

    db.commit()
    return {
        "status": "success",
        "message": f"Final frame selection '{req.final_selected_frame_id}' recorded successfully.",
        "final_selected_frame_id": appt.final_selected_frame_id,
        "visit_status": appt.visit_status
    }

@router.put("/home-trials/{id}/assign")
def assign_home_trial_optometrist(
    id: int,
    req: AppointmentAssignRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Only optical store owners can assign optometrists.")
    appt = db.query(Appointment).filter(
        Appointment.id == id,
        (Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None if current_shop.id == 1 else False)
    ).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Home trial appointment request not found.")

    doc = db.query(Doctor).filter(
        Doctor.id == req.doctor_id,
        (Doctor.shop_id == current_shop.id) | (Doctor.shop_id == None if current_shop.id == 1 else False)
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Optometrist not found or not affiliated with your optical store.")

    appt.doctor_id = doc.id
    if appt.visit_status in ["Requested", "Pending", "Pending Store Review", "Pending Shop Confirmation", "Shop Accepted", None]:
        appt.visit_status = "Pending Optometrist Approval"
        if not appt.status:
            appt.status = "Pending"
    appt.status_history_json = append_status_history(appt.status_history_json, "Optometrist Assigned", "Pending Optometrist Approval")

    # Send customer notification
    cust = _find_customer_for_appt(db, appt)
    if cust:
        notif = CustomerNotification(
            customer_id=cust.id,
            shop_id=current_shop.id,
            title="Optometrist Assigned for Review",
            message=f"Optometrist {doc.name} from {current_shop.shop_name} has been assigned to review your home frame trial ({appt.appointment_id}) for {appt.appointment_date} at {appt.appointment_time}.",
            notification_type="home_trial",
            reference_id=appt.appointment_id
        )
        db.add(notif)

    db.commit()
    return {
        "status": "success",
        "message": f"Optometrist {doc.name} assigned to review home trial {appt.appointment_id}.",
        "doctor_name": doc.name,
        "doctor_id": doc.id,
        "visit_status": appt.visit_status,
        "status_history": unpack_status_history(appt.status_history_json, appt.visit_status or appt.status, appt.created_at)
    }

# ----------------- VISION TEST & IN-SHOP OPTOMETRIST MANAGEMENT -----------------

class OptometristAvailabilityUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    mobile: Optional[str] = None
    profile_photo: Optional[str] = None
    password: Optional[str] = None
    available_days: Optional[str] = None
    available_hours: Optional[str] = None
    is_available: Optional[bool] = None
    is_active: Optional[bool] = None
    specialization: Optional[str] = None
    qualification: Optional[str] = None

class ConfirmedPrescriptionRecordRequest(BaseModel):
    sph_od: float
    cyl_od: float = 0.0
    axis_od: float = 0.0
    add_od: Optional[float] = None
    sph_os: float
    cyl_os: float = 0.0
    axis_os: float = 0.0
    add_os: Optional[float] = None
    ipd_mm: Optional[float] = None
    notes: Optional[str] = None
    optometrist_name: Optional[str] = None

@router.get("/optometrists")
def list_shop_optometrists(current_shop: Shop = Depends(get_current_shop), db: Session = Depends(get_db)):
    """List optometrists working at this optical store."""
    docs = db.query(Doctor).filter(
        (Doctor.shop_id == current_shop.id) | (Doctor.shop_id == None if current_shop.id == 1 else False)
    ).all()
    return {
        "status": "success",
        "optometrists": [
            {
                "id": d.id,
                "name": d.name,
                "email": d.email,
                "mobile": d.mobile,
                "profile_photo": d.profile_photo,
                "specialization": d.specialization,
                "qualification": d.qualification,
                "registration_number": d.registration_number,
                "available_days": d.available_days or "Mon,Tue,Wed,Thu,Fri,Sat",
                "available_hours": d.available_hours or "09:00 AM - 06:00 PM",
                "is_available": d.is_available if d.is_available is not None else True,
                "is_active": d.is_active if d.is_active is not None else True,
                "created_at": d.created_at.strftime("%d %b %Y") if d.created_at else ""
            }
            for d in docs
        ]
    }

@router.put("/optometrists/{id}")
def update_optometrist(
    id: int,
    req: OptometristAvailabilityUpdate,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    doc = db.query(Doctor).filter(
        Doctor.id == id,
        (Doctor.shop_id == current_shop.id) | (Doctor.shop_id == None if current_shop.id == 1 else False)
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Optometrist not found.")

    if req.name is not None and req.name.strip():
        doc.name = req.name.strip()
    if req.mobile is not None and req.mobile.strip():
        doc.mobile = req.mobile.strip()
    if req.email is not None and req.email.strip():
        em = req.email.lower().strip()
        if em != doc.email:
            existing = db.query(Doctor).filter(Doctor.email == em, Doctor.id != doc.id).first()
            if existing:
                raise HTTPException(status_code=400, detail="This email is already in use by another optometrist.")
            doc.email = em
    if req.profile_photo is not None:
        doc.profile_photo = req.profile_photo.strip()
    if req.password is not None and len(req.password.strip()) >= 6:
        doc.password_hash = hash_password(req.password.strip())
    if req.available_days is not None:
        doc.available_days = req.available_days.strip()
    if req.available_hours is not None:
        doc.available_hours = req.available_hours.strip()
    if req.is_available is not None:
        doc.is_available = req.is_available
    if req.is_active is not None:
        doc.is_active = req.is_active
    if req.specialization is not None:
        doc.specialization = req.specialization.strip()
    if req.qualification is not None:
        doc.qualification = req.qualification.strip()

    db.commit()
    db.refresh(doc)
    return {
        "status": "success",
        "message": f"Updated Optometrist '{doc.name}' profile and schedule successfully.",
        "optometrist": {
            "id": doc.id,
            "name": doc.name,
            "email": doc.email,
            "mobile": doc.mobile,
            "profile_photo": doc.profile_photo,
            "specialization": doc.specialization,
            "qualification": doc.qualification,
            "available_days": doc.available_days,
            "available_hours": doc.available_hours,
            "is_available": doc.is_available,
            "is_active": doc.is_active
        }
    }

@router.get("/vision-tests")
def list_shop_vision_tests(
    doctor_id: Optional[int] = Query(None),
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    Unified Optometry Queue for Optical Store Portal:
    Lists Service A (Vision Test) and Service B (Home Frame Trial) appointments for clinical review,
    optometrist assignment, approval, and examination completion.
    """
    query = (
        db.query(Appointment)
        .options(joinedload(Appointment.doctor), joinedload(Appointment.shop))
        .filter(
            (Appointment.shop_id == current_shop.id) | ((Appointment.shop_id == None) if current_shop.id == 1 else False),
            Appointment.appointment_type == "home_testing"
        )
    )
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        opt_id = getattr(current_shop, "_optometrist_id", None)
        query = query.filter(Appointment.doctor_id == opt_id)
    elif doctor_id is not None:
        query = query.filter(Appointment.doctor_id == doctor_id)

    appts = query.order_by(Appointment.id.desc()).all()
    prod_by_id, prod_by_code = _build_product_lookup_maps(db)
    cust_by_id, cust_by_mob10, cust_by_email = _build_customer_lookup_maps(db)

    results = []
    for a in appts:
        rx = None
        if a.prescription_data_json:
            try:
                rx = json.loads(a.prescription_data_json)
            except Exception:
                rx = None
        raw_frames = []
        if a.selected_frames_json:
            try:
                parsed_f = json.loads(a.selected_frames_json)
                if isinstance(parsed_f, list):
                    raw_frames = parsed_f
            except Exception:
                raw_frames = []
        enriched_frames = [helper_enrich_frame(f, db, prod_by_id, prod_by_code) for f in raw_frames]

        clean_mob = re.sub(r"\D", "", a.mobile_number or "")[-10:]
        cust_obj = (
            cust_by_id.get(a.customer_id)
            or (cust_by_mob10.get(clean_mob) if clean_mob else None)
            or cust_by_email.get((a.email or "").strip().lower())
        )
        results.append({
            "id": a.id,
            "appointment_id": a.appointment_id,
            "customer_id": a.customer_id or (cust_obj.id if cust_obj else None),
            "shop_id": a.shop_id,
            "shop_name": a.shop.shop_name if a.shop else current_shop.shop_name,
            "service_type": a.service_type or ("both" if enriched_frames else "vision_test"),
            "customer_name": a.full_name,
            "customer_phone": a.mobile_number,
            "customer_email": a.email,
            "customer_address": a.home_address,
            "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time,
            "purpose": a.purpose,
            "additional_message": a.additional_message,
            "visit_status": a.visit_status or a.status,
            "status": a.status,
            "has_prescription": a.has_prescription,
            "prescription_file": a.prescription_file,
            "prescription_data": rx,
            "selected_frames": enriched_frames,
            "face_shape": a.face_shape,
            "ipd_mm": a.ipd_mm,
            "eye_shape": a.eye_shape,
            "face_width_mm": a.face_width_mm,
            "face_analysis_summary": a.face_analysis_summary,
            "doctor_id": a.doctor_id,
            "doctor_name": a.doctor.name if a.doctor else "Unassigned",
            "doctor_notes": a.doctor_notes,
            "rejection_reason": a.rejection_reason,
            "consultation_fee": float(a.consultation_fee if a.consultation_fee is not None else 299.0),
            "payment_method": a.payment_method or "Cash / UPI on Visit",
            "payment_status": a.payment_status or "Pending",
            "status_history": unpack_status_history(a.status_history_json),
            "created_at": a.created_at.strftime("%d %b %Y, %I:%M %p") if a.created_at else ""
        })
    return results

@router.put("/vision-tests/{id}/assign")
def assign_vision_test_optometrist(
    id: int,
    req: AppointmentAssignRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    if getattr(current_shop, "_caller_role", None) == "optometrist":
        raise HTTPException(status_code=403, detail="Only optical store owners can assign optometrists.")
    appt_query = db.query(Appointment).filter(Appointment.id == id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    doc = db.query(Doctor).filter(
        Doctor.id == req.doctor_id,
        (Doctor.shop_id == current_shop.id) | ((Doctor.shop_id == None) if current_shop.id == 1 else False),
        Doctor.is_active == True
    ).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Optometrist not found or inactive.")

    appt.doctor_id = doc.id
    if (appt.status or "Pending") in ("Pending", "Shop Accepted"):
        appt.visit_status = "Pending Optometrist Approval"
    else:
        appt.visit_status = "Appointment Confirmed"
    appt.status_history_json = append_status_history(appt.status_history_json, "Optometrist Assigned", "Pending Optometrist Approval")

    cust = _find_customer_for_appt(db, appt)
    if cust:
        notif = CustomerNotification(
            customer_id=cust.id,
            shop_id=current_shop.id,
            title="Optometrist Assigned for Review",
            message=f"Optometrist {doc.name} from {current_shop.shop_name} has been assigned to review your appointment ({appt.appointment_id}) for {appt.appointment_date} at {appt.appointment_time}.",
            notification_type="vision_test",
            reference_id=appt.appointment_id
        )
        db.add(notif)

    db.commit()
    return {
        "status": "success",
        "message": f"Optometrist {doc.name} assigned to appointment {appt.appointment_id} (Pending Optometrist Approval).",
        "doctor_id": doc.id,
        "doctor_name": doc.name,
        "visit_status": appt.visit_status,
        "appointment_status": appt.status,
        "status_history": unpack_status_history(appt.status_history_json)
    }

@router.post("/vision-tests/{id}/record-prescription")
def record_confirmed_prescription(
    id: int,
    req: ConfirmedPrescriptionRecordRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    Optometrist records actual confirmed exam prescription.
    Eye power values are entered by the optometrist based on an actual exam.
    The system never invents or estimates eye power from camera images.
    """
    appt_query = db.query(Appointment).filter(Appointment.id == id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    doc_name = req.optometrist_name or (appt.doctor.name if appt.doctor else "Certified Optometrist")

    rx_payload = {
        "recorded_at": datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
        "optometrist_name": doc_name,
        "shop_name": current_shop.shop_name,
        "right_eye_od": {
            "sph": req.sph_od,
            "cyl": req.cyl_od,
            "axis": req.axis_od,
            "add": req.add_od
        },
        "left_eye_os": {
            "sph": req.sph_os,
            "cyl": req.cyl_os,
            "axis": req.axis_os,
            "add": req.add_os
        },
        "ipd_mm": req.ipd_mm or appt.ipd_mm,
        "clinical_notes": req.notes or "Full refraction exam completed. Vision fully corrected."
    }

    appt.prescription_data_json = json.dumps(rx_payload)
    appt.has_prescription = True
    appt.visit_status = "Examination Completed"
    appt.status = "Completed"
    appt.status_history_json = append_status_history(appt.status_history_json, "Examination in Progress", "Examination Completed")
    if req.notes:
        appt.doctor_notes = req.notes

    clean_mob = appt.mobile_number[-10:] if appt.mobile_number else ""
    cust = db.query(Customer).filter((Customer.mobile.endswith(clean_mob)) | (Customer.email == appt.email)).first()
    if cust:
        notif = CustomerNotification(
            customer_id=cust.id,
            shop_id=current_shop.id,
            title="Confirmed Prescription Ready",
            message=f"Optometrist {doc_name} from {current_shop.shop_name} has recorded your confirmed eye prescription. You can view it anytime in your portal.",
            notification_type="prescription",
            reference_id=appt.appointment_id
        )
        db.add(notif)

    db.commit()
    return {
        "status": "success",
        "message": f"Confirmed prescription recorded successfully by {doc_name}.",
        "prescription": rx_payload,
        "visit_status": appt.visit_status,
        "status_history": unpack_status_history(appt.status_history_json)
    }

class VisionTestStatusUpdateRequest(BaseModel):
    status: str
    notes: Optional[str] = None
    rejection_reason: Optional[str] = None

@router.put("/vision-tests/{id}/status")
def update_vision_test_status(
    id: int,
    req: VisionTestStatusUpdateRequest,
    current_shop: Shop = Depends(get_current_shop),
    db: Session = Depends(get_db)
):
    """
    Optometrist or Optical Shop Owner updates examination status
    (e.g. 'Approved', 'Rejected', 'Scheduled', 'In Progress', 'Completed', 'Cancelled').
    """
    appt_query = db.query(Appointment).filter(Appointment.id == id)
    if current_shop.id == 1:
        appt_query = appt_query.filter((Appointment.shop_id == current_shop.id) | (Appointment.shop_id == None))
    else:
        appt_query = appt_query.filter(Appointment.shop_id == current_shop.id)
    appt = appt_query.first()
    if not appt:
        raise HTTPException(status_code=404, detail="Vision test appointment not found.")

    receipt = _apply_appointment_stage(
        db, appt, req.status, current_shop,
        rejection_reason=req.rejection_reason,
        notes=req.notes,
        notif_type="vision_test"
    )
    db.commit()
    return {
        "status": "success",
        "message": f"Vision test appointment #{appt.appointment_id} status updated to '{appt.visit_status}'.",
        "appointment_id": appt.appointment_id,
        "receipt_number": receipt.receipt_number if receipt else None,
        "visit_status": appt.visit_status,
        "status": appt.status,
        "rejection_reason": appt.rejection_reason,
        "status_history": unpack_status_history(appt.status_history_json, appt.visit_status or appt.status, appt.created_at)
    }
