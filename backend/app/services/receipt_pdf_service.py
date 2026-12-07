import io
import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT

def generate_appointment_receipt_pdf(receipt) -> bytes:
    """
    Generate an official Appointment Confirmation Receipt PDF using ReportLab.
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'ReceiptTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0d7665')
    )
    subtitle_style = ParagraphStyle(
        'ReceiptSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#64748b'),
        alignment=TA_LEFT
    )
    label_style = ParagraphStyle(
        'FieldLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#475569')
    )
    val_style = ParagraphStyle(
        'FieldValue',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#0f172a')
    )
    val_bold = ParagraphStyle(
        'FieldValueBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor('#0f172a')
    )
    badge_confirmed = ParagraphStyle(
        'BadgeConfirmed',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#15803d'),
        alignment=TA_RIGHT
    )
    badge_rescheduled = ParagraphStyle(
        'BadgeRescheduled',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#0284c7'),
        alignment=TA_RIGHT
    )
    notice_style = ParagraphStyle(
        'NoticeStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#64748b')
    )
    footer_style = ParagraphStyle(
        'FooterStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor('#94a3b8'),
        alignment=TA_CENTER
    )

    story = []

    # 1. Header Row (Brand Logo/Name on Left, Status Badge on Right)
    status_text = (receipt.appointment_status or "Confirmed").upper()
    is_rescheduled = "RESCHEDULED" in status_text or getattr(receipt, 'version', 1) > 1
    badge_elem = Paragraph(
        f"STATUS: <b>{status_text}</b>" + (f" (v{receipt.version})" if getattr(receipt, 'version', 1) > 1 else ""),
        badge_rescheduled if is_rescheduled else badge_confirmed
    )

    header_table_data = [
        [
            Paragraph("<b>EYEReach</b><br/><font size='9' color='#0d7665'>DOORSTEP OPTICAL CARE &amp; VISION DIAGNOSTICS</font>", title_style),
            badge_elem
        ]
    ]
    header_table = Table(header_table_data, colWidths=[340, 180])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 10))

    # Document Title Banner
    story.append(Paragraph("APPOINTMENT CONFIRMATION RECEIPT", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0d7665'), spaceAfter=12, spaceBefore=4))

    # Meta Summary Box: Receipt Number, Confirmation Date, Appointment Code
    conf_dt_str = receipt.confirmation_date.strftime("%d %b %Y, %I:%M %p") if isinstance(receipt.confirmation_date, datetime.datetime) else str(receipt.confirmation_date or "")
    meta_data = [
        [
            Paragraph("<b>Receipt Number:</b>", label_style),
            Paragraph(str(receipt.receipt_number or "—"), val_bold),
            Paragraph("<b>Confirmation Date:</b>", label_style),
            Paragraph(conf_dt_str, val_style)
        ],
        [
            Paragraph("<b>Appointment ID:</b>", label_style),
            Paragraph(str(receipt.appointment_code or "—"), val_bold),
            Paragraph("<b>Service Model:</b>", label_style),
            Paragraph("Doorstep Optical Care", val_style)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[110, 150, 110, 150])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    # 2. Two-Column Entity Information: Customer Details vs Optical Shop Details
    cust_info = (
        f"<b>{receipt.customer_name or '—'}</b><br/>"
        f"Contact: {receipt.customer_phone or '—'}<br/>"
        f"Email: {receipt.customer_email or '—'}<br/>"
        f"Address: {receipt.appointment_location or 'Provided on booking'}"
    )
    shop_info = (
        f"<b>{receipt.shop_name or '—'}</b><br/>"
        f"Contact: {receipt.shop_phone or 'Available via EyeReach'}<br/>"
        f"Email: {receipt.shop_email or '—'}<br/>"
        f"Address: {receipt.shop_address or 'Registered Optical Partner'}"
    )

    entity_table_data = [
        [
            Paragraph("<font color='#0d7665'><b>CUSTOMER INFORMATION</b></font>", label_style),
            Paragraph("<font color='#0d7665'><b>OPTICAL STORE / SUPPLIER</b></font>", label_style)
        ],
        [
            Paragraph(cust_info, val_style),
            Paragraph(shop_info, val_style)
        ]
    ]
    entity_table = Table(entity_table_data, colWidths=[255, 265])
    entity_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(entity_table)
    story.append(Spacer(1, 14))

    # 3. Appointment Service & Schedule Specifications
    story.append(Paragraph("<b>SCHEDULED APPOINTMENT SPECIFICATIONS</b>", label_style))
    story.append(Spacer(1, 4))

    spec_data = [
        [
            Paragraph("<b>Service Category</b>", label_style),
            Paragraph(str(receipt.service_type or "Home Vision Test & Doorstep Consultation"), val_bold)
        ],
        [
            Paragraph("<b>Scheduled Date</b>", label_style),
            Paragraph(str(receipt.appointment_date or "—"), val_bold)
        ],
        [
            Paragraph("<b>Confirmed Time Slot</b>", label_style),
            Paragraph(str(receipt.appointment_time or "—"), val_bold)
        ],
        [
            Paragraph("<b>Assigned Optometrist</b>", label_style),
            Paragraph(str(receipt.optometrist_name or "Licensed Optometrist (Designated by Store)"), val_bold)
        ],
        [
            Paragraph("<b>Appointment Location</b>", label_style),
            Paragraph(str(receipt.appointment_location or "Residential Doorstep Visit"), val_style)
        ],
        [
            Paragraph("<b>Appointment Status</b>", label_style),
            Paragraph(f"<font color='#15803d'><b>{status_text}</b></font>", val_style)
        ]
    ]

    if receipt.reschedule_history:
        spec_data.append([
            Paragraph("<b>Reschedule History</b>", label_style),
            Paragraph(str(receipt.reschedule_history), notice_style)
        ])

    spec_table = Table(spec_data, colWidths=[160, 360])
    spec_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(spec_table)
    story.append(Spacer(1, 14))

    # 4. Instructions for Customer
    notes_box = [
        [Paragraph(
            "<b>Important Instructions for Doorstep Visit:</b><br/>"
            "• Our visiting optometrist will arrive equipped with trial spectacle frames and ophthalmic diagnostic tools.<br/>"
            "• Please have any existing spectacles, contact lens packaging, or previous prescriptions ready for reference.<br/>"
            "• If payment is due upon visit, cash and direct digital store QR payments are accepted.<br/>"
            "• To reschedule or cancel your visit, please use your EyeReach Customer Portal at least 2 hours prior to the slot.",
            notice_style
        )]
    ]
    notes_table = Table(notes_box, colWidths=[520])
    notes_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f0fdf4')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#bbf7d0')),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(notes_table)
    story.append(Spacer(1, 16))

    # 5. Official Verification Stamp & Security Hash
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#cbd5e1'), spaceAfter=8, spaceBefore=4))
    gen_time_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    footer_text = (
        f"EyeReach Digital Confirmation System • Verified by {receipt.shop_name} • Generated: {gen_time_str}<br/>"
        f"Receipt Verification Hash: {abs(hash(str(receipt.receipt_number) + str(receipt.appointment_code))) % 100000000:08d} • Valid Doorstep Authorization Document"
    )
    story.append(Paragraph(footer_text, footer_style))

    doc.build(story)
    return buf.getvalue()


def generate_payment_receipt_pdf(receipt) -> bytes:
    """
    Generate an official Payment Receipt PDF using ReportLab.
    """
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'PayReceiptTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0d7665')
    )
    subtitle_style = ParagraphStyle(
        'PayReceiptSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#64748b'),
        alignment=TA_LEFT
    )
    label_style = ParagraphStyle(
        'FieldLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#475569')
    )
    val_style = ParagraphStyle(
        'FieldValue',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#0f172a')
    )
    val_bold = ParagraphStyle(
        'FieldValueBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor('#0f172a')
    )
    badge_paid = ParagraphStyle(
        'BadgePaid',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=colors.HexColor('#15803d'),
        alignment=TA_RIGHT
    )
    badge_pending = ParagraphStyle(
        'BadgePending',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#b45309'),
        alignment=TA_RIGHT
    )
    notice_style = ParagraphStyle(
        'NoticeStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#64748b')
    )
    footer_style = ParagraphStyle(
        'FooterStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor('#94a3b8'),
        alignment=TA_CENTER
    )

    story = []

    is_paid = (receipt.payment_status or "").upper() == "PAID"

    # 1. Header
    badge_elem = Paragraph(
        f"PAYMENT STATUS: <b>{receipt.payment_status.upper() if receipt.payment_status else 'PENDING'}</b>",
        badge_paid if is_paid else badge_pending
    )

    header_table_data = [
        [
            Paragraph("<b>EYEReach</b><br/><font size='9' color='#0d7665'>OFFICIAL PAYMENT RECEIPT &amp; VOUCHER</font>", title_style),
            badge_elem
        ]
    ]
    header_table = Table(header_table_data, colWidths=[340, 180])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 10))

    story.append(Paragraph(f"RECEIPT FOR {receipt.receipt_type.upper() if receipt.receipt_type else 'PAYMENT'}", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0d7665'), spaceAfter=12, spaceBefore=4))

    # Meta Summary Box
    paid_dt_str = receipt.paid_at.strftime("%d %b %Y, %I:%M %p") if isinstance(receipt.paid_at, datetime.datetime) else (str(receipt.paid_at) if receipt.paid_at else "Pending Collection")
    meta_data = [
        [
            Paragraph("<b>Payment Receipt #:</b>", label_style),
            Paragraph(str(receipt.receipt_number or "—"), val_bold),
            Paragraph("<b>Payment Date:</b>", label_style),
            Paragraph(paid_dt_str, val_style)
        ],
        [
            Paragraph("<b>Reference Code:</b>", label_style),
            Paragraph(str(receipt.order_number or receipt.appointment_code or "—"), val_bold),
            Paragraph("<b>Payment Method:</b>", label_style),
            Paragraph(str(receipt.payment_method or "Cash on Delivery / Visit"), val_style)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[120, 140, 110, 150])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    # Entity Information
    cust_info = (
        f"<b>{receipt.customer_name or '—'}</b><br/>"
        f"Contact: {receipt.customer_phone or '—'}<br/>"
        f"Email: {receipt.customer_email or '—'}"
    )
    shop_info = (
        f"<b>{receipt.shop_name or '—'}</b><br/>"
        f"Contact: {receipt.shop_phone or 'Available via EyeReach'}<br/>"
        f"Email: {receipt.shop_email or '—'}<br/>"
        f"Address: {receipt.shop_address or 'Registered Optical Partner'}"
    )

    entity_table_data = [
        [
            Paragraph("<font color='#0d7665'><b>BILLED TO (CUSTOMER)</b></font>", label_style),
            Paragraph("<font color='#0d7665'><b>SUPPLIED BY (OPTICAL STORE)</b></font>", label_style)
        ],
        [
            Paragraph(cust_info, val_style),
            Paragraph(shop_info, val_style)
        ]
    ]
    entity_table = Table(entity_table_data, colWidths=[255, 265])
    entity_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(entity_table)
    story.append(Spacer(1, 14))

    # Line Item Breakdown
    story.append(Paragraph("<b>PAYMENT ITEMIZATION &amp; SUMMARY</b>", label_style))
    story.append(Spacer(1, 4))

    curr = receipt.currency or "₹"
    qty = int(getattr(receipt, 'quantity', 1) or 1)
    u_price = float(getattr(receipt, 'unit_price', None) or (float(receipt.amount or 0) / max(1, qty)))
    tax_rate = float(getattr(receipt, 'tax_rate', 12.0) or 12.0)
    subtotal = float(getattr(receipt, 'subtotal', None) or round(float(receipt.amount or 0) / (1.0 + tax_rate / 100.0), 2))
    tax_amt = float(getattr(receipt, 'tax_amount', None) or round(float(receipt.amount or 0) - subtotal, 2))
    disc_amt = float(getattr(receipt, 'discount_amount', 0.0) or 0.0)
    inv_no = getattr(receipt, 'invoice_number', None) or receipt.receipt_number

    item_rows = [
        [
            Paragraph(f"<b>Description / Service (Invoice #{inv_no})</b>", label_style),
            Paragraph("<b>Total Amount</b>", ParagraphStyle('RHead', parent=label_style, alignment=TA_RIGHT))
        ],
        [
            Paragraph(f"{str(receipt.description or 'Optical Product / Service')}<br/><font color='#64748b' size='8'>Qty: {qty} × Unit Price: {curr}{u_price:.2f}</font>", val_style),
            Paragraph(f"{curr}{(u_price * qty):.2f}", ParagraphStyle('RAmount', parent=val_bold, alignment=TA_RIGHT))
        ],
        [
            Paragraph(f"Taxable Subtotal &amp; Optical GST ({tax_rate:.0f}% inclusive: {curr}{tax_amt:.2f})" + (f" • Discount: -{curr}{disc_amt:.2f}" if disc_amt > 0 else ""), val_style),
            Paragraph(f"{curr}{subtotal:.2f} + {curr}{tax_amt:.2f}", ParagraphStyle('SubA', parent=val_style, alignment=TA_RIGHT))
        ],
        [
            Paragraph("<b>FINAL PAYABLE AMOUNT:</b>", ParagraphStyle('TotL', parent=label_style, alignment=TA_RIGHT)),
            Paragraph(f"<b>{curr}{float(receipt.amount or 0):.2f}</b>", ParagraphStyle('TotV', parent=title_style, fontSize=12, leading=14, alignment=TA_RIGHT))
        ]
    ]
    item_table = Table(item_rows, colWidths=[380, 140])
    item_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(item_table)
    story.append(Spacer(1, 14))

    # Verification and Collection Details
    verif_rows = [
        [
            Paragraph("<b>Transaction / Voucher Reference</b>", label_style),
            Paragraph(str(receipt.transaction_id or ("Cash on Visit Voucher" if is_paid else "Awaiting Cash Collection")), val_bold)
        ],
        [
            Paragraph("<b>Payment Status</b>", label_style),
            Paragraph(
                f"<font color='#15803d'><b>PAID IN FULL</b></font>" if is_paid else "<font color='#b45309'><b>PAYMENT PENDING</b></font>",
                val_style
            )
        ]
    ]
    if receipt.cash_collected_by:
        verif_rows.append([
            Paragraph("<b>Cash Confirmed / Received By</b>", label_style),
            Paragraph(str(receipt.cash_collected_by), val_bold)
        ])
    if receipt.notes:
        verif_rows.append([
            Paragraph("<b>Payment Notes</b>", label_style),
            Paragraph(str(receipt.notes), val_style)
        ])

    verif_table = Table(verif_rows, colWidths=[180, 340])
    verif_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#f8fafc')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(verif_table)
    story.append(Spacer(1, 14))

    # Notice
    p_notice = (
        "<b>Payment Policy Notice:</b><br/>"
        "• For Doorstep and Home Delivery services, cash payments are collected upon frame handover or clinical exam.<br/>"
        "• This official payment receipt is issued by the supplying optical store upon verified cash receipt or digital transfer.<br/>"
        "• All optical products are covered under manufacturer warranty and store satisfaction guarantee."
    ) if is_paid else (
        "<b>Pending Payment Notice:</b><br/>"
        "• This document confirms the order or service booking. Total amount is payable via cash or store QR at the time of delivery/home examination.<br/>"
        "• An updated PAID receipt will be issued immediately upon cash collection confirmation."
    )
    story.append(Table([[Paragraph(p_notice, notice_style)]], colWidths=[520], style=[
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f0fdf4') if is_paid else colors.HexColor('#fffbeb')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#bbf7d0') if is_paid else colors.HexColor('#fde68a')),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
        ('LEFTPADDING', (0, 0), (-1, -1), 9),
        ('RIGHTPADDING', (0, 0), (-1, -1), 9),
    ]))
    story.append(Spacer(1, 16))

    # Footer
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#cbd5e1'), spaceAfter=8, spaceBefore=4))
    gen_time_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    footer_text = (
        f"EyeReach Certified Transaction System • Verified Partner: {receipt.shop_name} • Generated: {gen_time_str}<br/>"
        f"Digital Receipt Hash: {abs(hash(str(receipt.receipt_number) + str(receipt.amount))) % 100000000:08d} • Valid Proof of Purchase"
    )
    story.append(Paragraph(footer_text, footer_style))

    doc.build(story)
    return buf.getvalue()
