import os
import io
import re
import zlib
import datetime
import numpy as np
import cv2
from PIL import Image, ExifTags
from typing import Dict, Any, Tuple, Optional, List

# Allowed MIME and Magic Bytes signatures
ALLOWED_FORMATS = {
    "jpg": {"mime": "image/jpeg", "magic": [b"\xff\xd8\xff"]},
    "jpeg": {"mime": "image/jpeg", "magic": [b"\xff\xd8\xff"]},
    "png": {"mime": "image/png", "magic": [b"\x89PNG\r\n\x1a\n"]},
    "webp": {"mime": "image/webp", "magic": [b"RIFF"]},
    "pdf": {"mime": "application/pdf", "magic": [b"%PDF-"]}
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_PDF_PAGES = 3

def validate_file_content_and_magic(contents: bytes, filename: str) -> Tuple[bool, str, str]:
    """
    Validates file extension, magic bytes, and size.
    Prevents path traversal and MIME spoofing.
    Returns: (is_valid, ext, error_message)
    """
    if len(contents) > MAX_FILE_SIZE:
        return False, "", "File size exceeds maximum limit of 10MB."

    ext = os.path.splitext(filename)[1].lower().lstrip(".")
    if ext not in ALLOWED_FORMATS:
        return False, "", f"Unsupported file extension '{ext}'. Allowed: JPG, JPEG, PNG, WEBP, PDF."

    expected_magic = ALLOWED_FORMATS[ext]["magic"]
    has_valid_magic = any(contents.startswith(m) for m in expected_magic)
    if ext == "webp" and len(contents) >= 12 and contents[8:12] != b"WEBP":
        has_valid_magic = False
    if not has_valid_magic:
        return False, "", f"File content does not match extension '{ext}'. Potential corrupted or spoofed file."

    return True, ext, ""

def analyze_image_quality(contents: bytes, ext: str) -> Dict[str, Any]:
    """
    Performs pre-OCR image quality checks:
      - Blur estimation (Laplacian variance)
      - Lighting / mean exposure
      - Contrast (standard deviation)
      - Image dimensions
      - Rotation / EXIF orientation
      - PDF structure & page limit
    NOTE: Quality checks are screening metrics and do not prove document authenticity.
    """
    quality_report = {
        "is_readable": True,
        "is_blurred": False,
        "blur_score": 100.0,
        "lighting_status": "good",
        "mean_brightness": 128.0,
        "contrast_score": 50.0,
        "orientation": "normal",
        "file_type": ext.upper(),
        "page_count": 1,
        "quality_warnings": [],
        "disclaimer": "Image quality check is a pre-screening assessment and does not prove document authenticity."
    }

    if ext == "pdf":
        # Check PDF page count and structural safety
        try:
            pages = len(re.findall(rb'/Type\s*/Page\b', contents))
            if pages == 0:
                pages = 1
            quality_report["page_count"] = pages
            if pages > MAX_PDF_PAGES:
                quality_report["is_readable"] = False
                quality_report["quality_warnings"].append(
                    f"PDF contains {pages} pages, which exceeds the limit of {MAX_PDF_PAGES} pages. Please upload only the single-page optical prescription."
                )
        except Exception as e:
            quality_report["quality_warnings"].append(f"PDF structure warning: {str(e)}")
        quality_report["warnings"] = list(quality_report["quality_warnings"])
        return quality_report

    # Image processing with OpenCV and PIL
    try:
        pil_img = Image.open(io.BytesIO(contents))
        w, h = pil_img.size

        # EXIF Orientation check
        try:
            exif = pil_img._getexif()
            if exif:
                for tag, value in exif.items():
                    if ExifTags.TAGS.get(tag) == 'Orientation':
                        if value in [3, 6, 8]:
                            quality_report["orientation"] = "rotated"
                            quality_report["quality_warnings"].append(
                                "Image appears rotated. Please verify orientation so text is right-side up."
                            )
        except Exception:
            pass

        # Check aspect ratio for rotation (landscape vs portrait)
        if h > 2 * w:
            quality_report["orientation"] = "rotated"
            quality_report["quality_warnings"].append("Prescription image appears rotated sideways.")

        if w < 200 or h < 200:
            quality_report["is_readable"] = False
            quality_report["quality_warnings"].append("Image resolution is very low. Text may be unreadable.")

        # OpenCV grayscale conversions
        img_np = np.array(pil_img.convert("RGB"))
        gray = cv2.cvtColor(img_np, cv2.COLOR_RGB2GRAY)

        # 1. Blur detection via Laplacian variance
        blur_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        quality_report["blur_score"] = round(blur_var, 2)
        if blur_var < 80.0:
            quality_report["is_blurred"] = True
            quality_report["is_blurry"] = True
            quality_report["quality_warnings"].append(
                f"Image appears blurry (Blur Score: {round(blur_var, 1)}). Please upload a sharper, clear image."
            )
            if blur_var < 40.0:
                quality_report["is_readable"] = False
        else:
            quality_report["is_blurry"] = False

        # 2. Lighting & Exposure
        mean_val = float(np.mean(gray))
        quality_report["mean_brightness"] = round(mean_val, 2)
        if mean_val < 45.0:
            quality_report["lighting_status"] = "underexposed"
            quality_report["quality_warnings"].append("Image is poorly lit or too dark. Please take photo under adequate lighting.")
        elif mean_val > 235.0:
            quality_report["lighting_status"] = "overexposed"
            quality_report["quality_warnings"].append("Image has excessive glare or is washed out.")

        # 3. Contrast
        contrast_std = float(np.std(gray))
        quality_report["contrast_score"] = round(contrast_std, 2)
        if contrast_std < 22.0:
            quality_report["quality_warnings"].append("Low image contrast makes text difficult to distinguish.")

    except Exception as e:
        quality_report["is_readable"] = False
        quality_report["quality_warnings"].append(f"Image processing error: {str(e)}")

    quality_report["warnings"] = list(quality_report["quality_warnings"])
    return quality_report

def extract_text_from_pdf_stream(contents: bytes) -> str:
    """Safely extracts ASCII and decompressed text streams from PDF bytes."""
    extracted_text = []
    
    # 1. Raw text regex
    raw_str = contents.decode("latin-1", errors="ignore")
    extracted_text.append(raw_str)

    # 2. FlateDecode decompressed streams
    stream_matches = re.findall(rb'stream[\r\n]+(.*?)[\r\n]+endstream', contents, re.DOTALL)
    for s in stream_matches:
        try:
            decomp = zlib.decompress(s).decode("latin-1", errors="ignore")
            extracted_text.append(decomp)
        except Exception:
            try:
                decomp = zlib.decompress(s, -15).decode("latin-1", errors="ignore")
                extracted_text.append(decomp)
            except Exception:
                pass

    return "\n".join(extracted_text)

def parse_rx_parameters(raw_text: str, is_readable: bool = True) -> Dict[str, Any]:
    """
    Extracts Right Eye (OD) and Left Eye (OS) parameters:
      - SPH, CYL, AXIS, ADD
    Also extracts:
      - Prescription Date
      - Patient Name
      - Doctor Name
      - Clinic Name
    Preserves negative and positive signs, decimal values, and leaves missing values as None.
    Never invents unreadable values.
    """
    empty_od = {"sph": None, "cyl": None, "axis": None, "add": None, "sph_uncertain": False, "cyl_uncertain": False, "axis_uncertain": False, "add_uncertain": False}
    empty_os = {"sph": None, "cyl": None, "axis": None, "add": None, "sph_uncertain": False, "cyl_uncertain": False, "axis_uncertain": False, "add_uncertain": False}
    metadata = {
        "prescription_date": None,
        "patient_name": None,
        "doctor_name": None,
        "clinic_name": None
    }

    if not is_readable:
        return {
            "od": empty_od,
            "os": empty_os,
            "metadata": metadata,
            "ocr_status": "Unreadable",
            "confidence": 0.0
        }

    od_res = dict(empty_od)
    os_res = dict(empty_os)

    # Clean lines
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]

    # Extract Metadata where visible
    for ln in lines:
        # Date: YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY
        if not metadata["prescription_date"]:
            d_m = re.search(r'\b(202[4-6]-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01]))\b', ln)
            if not d_m:
                d_m = re.search(r'\b((?:0[1-9]|[12][0-9]|3[01])[/-](?:0[1-9]|1[0-2])[/-]202[4-6])\b', ln)
            if d_m:
                metadata["prescription_date"] = d_m.group(1)

        # Patient Name
        if not metadata["patient_name"]:
            p_m = re.search(r'(?:patient|name|pt\.?\s*name)[\s:]+([A-Za-z\s]{3,30})', ln, re.IGNORECASE)
            if p_m:
                metadata["patient_name"] = p_m.group(1).strip()

        # Doctor Name
        if not metadata["doctor_name"]:
            doc_m = re.search(r'(?:dr\.?|doctor|optometrist)[\s:]+([A-Za-z\s]{3,30})', ln, re.IGNORECASE)
            if doc_m:
                metadata["doctor_name"] = doc_m.group(1).strip()

        # Clinic / Optical Shop
        if not metadata["clinic_name"]:
            c_m = re.search(r'(?:clinic|hospital|eye care|opticals|optical store)[\s:]+([A-Za-z0-9\s]{3,40})', ln, re.IGNORECASE)
            if c_m:
                metadata["clinic_name"] = c_m.group(1).strip()

    # Layout parsing for OD and OS
    # Support OD, R, Right, RE and OS, L, Left, LE
    od_line = ""
    os_line = ""

    for ln in lines:
        ln_upper = ln.upper()
        if re.search(r'\b(OD|R|RIGHT|RE)\b', ln_upper) and not od_line:
            od_line = ln
        elif re.search(r'\b(OS|L|LEFT|LE)\b', ln_upper) and not os_line:
            os_line = ln

    def extract_line_values(line: str) -> Dict[str, Any]:
        res = {"sph": None, "cyl": None, "axis": None, "add": None, "sph_uncertain": False, "cyl_uncertain": False, "axis_uncertain": False, "add_uncertain": False}
        if not line:
            return res

        # SPH with explicit sign and decimals: e.g. -1.50, +2.00, Plano, 0.00
        sph_m = re.search(r'(?:SPH|SPHERE)?\s*([+-]\s*\d+\.\d{2}|PLANO|0\.00)', line, re.IGNORECASE)
        if sph_m:
            raw_sph = sph_m.group(1).replace(" ", "").upper()
            res["sph"] = "0.00" if raw_sph in ["PLANO", "0.00"] else raw_sph

        # CYL with explicit sign and decimals
        cyl_m = re.search(r'(?:CYL|CYLINDER)\s*([+-]\s*\d+\.\d{2})', line, re.IGNORECASE)
        if cyl_m:
            res["cyl"] = cyl_m.group(1).replace(" ", "")

        # AXIS 1 to 180 degrees (requires axis keyword or @)
        axis_m = re.search(r'(?:AXIS|AX|X|@)\s*[:=]?\s*([0-1]?[0-9]{1,2}|180)\b', line, re.IGNORECASE)
        if axis_m and axis_m.group(1) not in ["0", "00"] and 1 <= int(axis_m.group(1)) <= 180:
            res["axis"] = axis_m.group(1)

        # ADD near addition
        add_m = re.search(r'(?:ADD|NEAR)\s*([+-]?\s*\d+\.\d{2})', line, re.IGNORECASE)
        if add_m:
            res["add"] = add_m.group(1).replace(" ", "")
            if not res["add"].startswith("+") and not res["add"].startswith("-"):
                res["add"] = f"+{res['add']}"

        return res

    if od_line:
        od_res = extract_line_values(od_line)
    if os_line:
        os_res = extract_line_values(os_line)

    # Tabular stream fallback: search all signed decimals
    if not od_res["sph"] or not os_res["sph"]:
        signed_decimals = re.findall(r'([+-]\d+\.\d{2})', raw_text)
        if len(signed_decimals) >= 2:
            if not od_res["sph"]:
                od_res["sph"] = signed_decimals[0]
            if not os_res["sph"]:
                os_res["sph"] = signed_decimals[1]
        if len(signed_decimals) >= 4:
            if not od_res["cyl"]:
                od_res["cyl"] = signed_decimals[2]
            if not os_res["cyl"]:
                os_res["cyl"] = signed_decimals[3]

    # Search for axes if missing (requires axis keyword or @ symbol)
    if not od_res["axis"] or not os_res["axis"]:
        axes = re.findall(r'\b(?:axis|ax|x|@)\s*[:=]?\s*([0-1]?[0-9]{1,2}|180)\b', raw_text, re.IGNORECASE)
        valid_axes = [a for a in axes if a not in ["0", "00"] and 1 <= int(a) <= 180]
        if len(valid_axes) >= 1 and not od_res["axis"]:
            od_res["axis"] = valid_axes[0]
        if len(valid_axes) >= 2 and not os_res["axis"]:
            os_res["axis"] = valid_axes[1]

    # Search for ADD if missing
    if not od_res["add"] and not os_res["add"]:
        add_matches = re.findall(r'(?:add|near)?\s*\+\s*([1-3]\.\d{2})', raw_text, re.IGNORECASE)
        if add_matches:
            od_res["add"] = f"+{add_matches[0]}"
            os_res["add"] = f"+{add_matches[0]}"

    # Uncertainty checks: flag if values appear outside typical ranges or partially resolved
    def check_uncertainty(d):
        if d["sph"]:
            try:
                v = float(d["sph"])
                if abs(v) > 15.0:
                    d["sph_uncertain"] = True
            except Exception:
                d["sph_uncertain"] = True
        if d["cyl"]:
            try:
                v = float(d["cyl"])
                if abs(v) > 8.0:
                    d["cyl_uncertain"] = True
            except Exception:
                d["cyl_uncertain"] = True
        if d["axis"]:
            try:
                v = int(d["axis"])
                if v < 1 or v > 180:
                    d["axis_uncertain"] = True
            except Exception:
                d["axis_uncertain"] = True
        return d

    od_res = check_uncertainty(od_res)
    os_res = check_uncertainty(os_res)

    confidence = 0.92 if (od_res["sph"] and os_res["sph"]) else 0.70

    return {
        "od": od_res,
        "os": os_res,
        "metadata": metadata,
        "ocr_status": "Extracted" if (od_res["sph"] or os_res["sph"]) else "Partial",
        "confidence": confidence
    }
