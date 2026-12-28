"""
Disease reports near a farm: straight-line distance between pincodes, last 30 days, same animals
"""
import math
import re
from datetime import datetime, timedelta
from typing import Dict, List, Optional

import requests

from config import Config
from geocode import lookup_pincode


def get_db_records() -> List[Dict]:
    """All disease reports from the Node backend"""
    response = requests.get(f"{Config.NODEJS_API_BASE_URL}/sosdiseasealerts/get-all", timeout=10)
    response.raise_for_status()
    return response.json().get("data") or []


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance in kilometers between two points using Haversine formula"""
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return 2 * math.asin(math.sqrt(a)) * 6371  # Earth radius in km


def parse_date(value) -> Optional[datetime]:
    """Day of an ISO date such as '2025-12-07' or '2025-12-07T06:16:28.669Z'"""
    match = re.match(r"\d{4}-\d{2}-\d{2}", str(value or ""))
    return datetime.strptime(match.group(0), "%Y-%m-%d") if match else None


def normalize_farm_type(value) -> str:
    """'pigs' and 'pig' are the same farm type"""
    return str(value or "").lower().rstrip("s")


def find_nearby_alerts(pincode: str, farm_type: str, db_records: List[Dict],
                       distance_km: float = Config.ALERTS_DISTANCE_KM,
                       days_back: int = Config.ALERTS_DAYS_BACK) -> List[Dict]:
    """Reports within the distance and period for the same animals, nearest first"""
    farm = lookup_pincode(pincode)
    if not farm:
        raise ValueError(f"Pincode {pincode} was not found")

    now = datetime.now()
    alerts = []
    for record in db_records:
        reported = parse_date(record.get("reported_date"))
        place = lookup_pincode(record.get("pincode") or "")
        if not reported or not place or reported < now - timedelta(days=days_back):
            continue
        if farm_type != "both" and normalize_farm_type(record.get("farm_type")) not in (normalize_farm_type(farm_type), "both"):
            continue
        distance = round(haversine_distance(farm["lat"], farm["lng"], place["lat"], place["lng"]), 2)
        if distance > distance_km:
            continue
        days_ago = (now - reported).days
        alerts.append({
            "farm_type": record.get("farm_type"),
            "pincode": record.get("pincode"),
            "problem_reported": record.get("problem_reported") or "No description",
            "reported_date": record.get("reported_date"),
            "severity": (record.get("severity") or "low").lower(),
            "lat": place["lat"],
            "long": place["lng"],
            "distance_km": distance,
            "distance_calculated_haversine": distance,
            "is_within_7km": "yes",
            "days_ago": days_ago,
            "days_back_from_current": days_ago,
            "is_same_farm_type": "yes",
        })
    return sorted(alerts, key=lambda alert: alert["distance_km"])
