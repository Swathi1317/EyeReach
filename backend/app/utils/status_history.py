import datetime
import json
from typing import List, Optional

ORDER_STAGES = [
    "Order Placed",
    "Waiting for Store Approval",
    "Order Accepted",
    "Preparing Frames",
    "Ready for Dispatch",
    "Dispatched",
    "Out for Delivery",
    "Delivered",
]

APPOINTMENT_STAGES = [
    "Appointment Requested",
    "Pending Shop Confirmation",
    "Shop Accepted",
    "Optometrist Assigned",
    "Pending Optometrist Approval",
    "Appointment Accepted",
    "Appointment Confirmed",
    "Optometrist On the Way",
    "Examination in Progress",
    "Examination Completed",
]


def unpack_status_history(raw_json: Optional[str], fallback_stage: Optional[str] = None, created_at: Optional[datetime.datetime] = None) -> List[dict]:
    """Safely deserialize status history JSON list, synthesizing initial entry if legacy record lacks JSON."""
    items: List[dict] = []
    if raw_json:
        try:
            parsed = json.loads(raw_json)
            if isinstance(parsed, list):
                items = parsed
        except Exception:
            items = []
    if not items and fallback_stage:
        ts_dt = created_at or datetime.datetime.utcnow()
        items = [{
            "stage": fallback_stage,
            "timestamp": ts_dt.strftime("%d %b %Y, %I:%M %p"),
            "iso": ts_dt.isoformat()
        }]
    return items


def append_status_history(raw_json: Optional[str], *stages: str, note: Optional[str] = None) -> str:
    """Append one or more progression stages with timestamps if not already the latest stage."""
    history = unpack_status_history(raw_json)
    now = datetime.datetime.utcnow()
    ts_str = now.strftime("%d %b %Y, %I:%M %p")
    iso_str = now.isoformat()

    existing_stages = {h.get("stage") for h in history}
    for st in stages:
        clean_st = (st or "").strip()
        if not clean_st:
            continue
        if clean_st not in existing_stages:
            entry = {"stage": clean_st, "timestamp": ts_str, "iso": iso_str}
            if note:
                entry["note"] = note
            history.append(entry)
            existing_stages.add(clean_st)
        else:
            # Update timestamp for most recent duplicate transition
            for h in history:
                if h.get("stage") == clean_st:
                    h["timestamp"] = ts_str
                    h["iso"] = iso_str
                    if note:
                        h["note"] = note
                    break
    return json.dumps(history)
