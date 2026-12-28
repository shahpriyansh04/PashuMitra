"""Coordinates of Indian pincodes, from a bundled table with OpenStreetMap as backup."""
import gzip
import json
from functools import lru_cache
from typing import Optional

import requests

from config import Config


@lru_cache(maxsize=1)
def _table() -> dict:
    with gzip.open(Config.PINCODES_FILE, "rt", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=2048)
def lookup_pincode(pincode: str) -> Optional[dict]:
    """{'lat', 'lng', 'district', 'state'} or None when the pincode is unknown."""
    row = _table().get(str(pincode).strip())
    if row:
        lat, lng, district, state = row
        return {"lat": lat, "lng": lng, "district": district, "state": state}
    try:
        response = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"postalcode": pincode, "country": "India", "format": "json"},
            headers={"User-Agent": "FarmDiseaseAlert/1.0"},
            timeout=10,
        )
        data = response.json() if response.ok else []
    except requests.RequestException:
        return None
    if not data:
        return None
    return {"lat": float(data[0]["lat"]), "lng": float(data[0]["lon"]), "district": "", "state": ""}
