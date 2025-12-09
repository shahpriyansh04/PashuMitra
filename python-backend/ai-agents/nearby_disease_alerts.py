import json
import math
import requests
from datetime import datetime, timedelta
import re


def get_db_records():
    try:
        url = "http://localhost:3000/sosdiseasealerts/get-all"
        response = requests.get(url)
        response.raise_for_status()
        
        response_data = response.json()
        
        # Handle different response structures
        if isinstance(response_data, dict):
            # If response has a 'data' field, extract it
            if 'data' in response_data:
                db_records = response_data['data']
            # If response has 'alerts' field, extract it
            elif 'alerts' in response_data:
                db_records = response_data['alerts']
            else:
                db_records = response_data
        else:
            # Already an array
            db_records = response_data
        
        print(f"Fetched {len(db_records)} disease alert records from database")
        return db_records
        
    except requests.exceptions.RequestException as e:
        print(f"Error fetching disease alerts: {e}")
        return [] 

def find_lat_long_details(pincode: str):
    """Get latitude and longitude for a pincode using OpenStreetMap API"""
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        'postalcode': pincode,
        'country': 'India',
        'format': 'json'
    }
    headers = {'User-Agent': 'FarmDiseaseAlert/1.0'}
    
    response = requests.get(url, params=params, headers=headers, timeout=10)
    
    if response.status_code == 200:
        data = response.json()
        if data and len(data) > 0:
            return float(data[0]['lat']), float(data[0]['lon'])
    
    return None, None


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance in kilometers between two points using Haversine formula"""
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    
    return c * 6371  # Earth radius in km


def calculate_distances_and_save(current_farmer, db_records):
    """Calculate distances for all records and save intermediate JSON"""
    farmer_lat, farmer_lon = find_lat_long_details(current_farmer['pincode'])
    
    if not farmer_lat or not farmer_lon:
        print(f"Error: Could not get coordinates for farmer pincode {current_farmer['pincode']}")
        return []
    
    results = []
    
    for record in db_records:
        print(record)
        lat, lon = find_lat_long_details(record['pincode'])
        
        if not lat or not lon:
            print(f"Skipping {record['pincode']} - coordinates not found")
            continue
        
        distance = haversine_distance(farmer_lat, farmer_lon, lat, lon)
        distance_rounded = round(distance, 2)
        
        result = {
            "user_id": record['user_id'],
            "farm_type": record['farm_type'],
            "pincode": record['pincode'],
            "problem_reported": record['problem_reported'],
            "reported_date": record['reported_date'],
            "severity": record['severity'],
            "lat": lat,
            "long": lon,
            "distance_calculated_haversine": distance_rounded,
            "is_within_7km": "yes" if distance_rounded <= 7.0 else "no"
        }
        
        results.append(result)
        print(f"{record['pincode']}: {distance_rounded} km - {result['is_within_7km']}")
    
    # Don't save intermediate file - only save final filtered results
    # with open("intermediate_distance_calc_for_each_input_mockdb.json", 'w', encoding='utf-8') as f:
    #     json.dump(results, f, indent=4, ensure_ascii=False)
    
    return results


def parse_date(date_string):
    """
    Parse date string in various formats (ISO 8601, YYYY-MM-DD, etc.)
    Handles formats like:
    - '2025-12-07' (simple date)
    - '2025-12-07T06:16:28.669Z' (ISO 8601 with timezone)
    - '2025-12-07T06:16:28' (ISO 8601 without timezone)
    Returns datetime object with time set to 00:00:00
    """
    if not date_string:
        return None
    
    try:
        # Extract just the date part (YYYY-MM-DD) from ISO 8601 format
        # Handles formats like: '2025-12-07T06:16:28.669Z' or '2025-12-07'
        date_match = re.match(r'(\d{4}-\d{2}-\d{2})', str(date_string))
        if date_match:
            date_part = date_match.group(1)
            return datetime.strptime(date_part, '%Y-%m-%d')
        
        # If regex doesn't match, try direct parsing
        return datetime.strptime(str(date_string), '%Y-%m-%d')
    except Exception as e:
        print(f"⚠️ Warning: Could not parse date '{date_string}': {e}")
        return None


def filter_records(intermediate_data, current_farmer, days_back=30):
    """Filter records by distance (7km), date (30 days), and farm type"""
    cutoff_date = datetime.now() - timedelta(days=days_back)
    current_date = datetime.now()
    
    filtered = []
    
    for record in intermediate_data:
        # Filter: within 7km
        if record['is_within_7km'] != "yes":
            continue
        
        # Filter: within last 30 days
        report_date = parse_date(record['reported_date'])
        if report_date is None:
            print(f"⚠️ Skipping record with invalid date: {record.get('reported_date', 'N/A')}")
            continue
        
        if report_date < cutoff_date:
            continue
        
        # Filter: same farm type (compulsory)
        if record['farm_type'] != current_farmer['farm_type']:
            continue
        
        # Calculate days back from current date
        days_difference = (current_date - report_date).days
        
        # Add to filtered results with complete schema
        alert = {
            "user_id": record['user_id'],
            "farm_type": record['farm_type'],
            "pincode": record['pincode'],
            "problem_reported": record['problem_reported'],
            "reported_date": record['reported_date'],
            "severity": record['severity'],
            "lat": record['lat'],
            "long": record['long'],
            "distance_calculated_haversine": record['distance_calculated_haversine'],
            "is_within_7km": "yes",
            "days_back_from_current": days_difference,
            "is_same_farm_type": "yes",
            "use_for_alerts": "yes"
        }
        filtered.append(alert)
    
    return filtered


def main():
    # Current farmer details
    current_farmer = {
        "user_id": "CURRENT_FARMER",
        "farm_type": "poultry",
        "pincode": "400068",
        "current_date": datetime.now().strftime('%Y-%m-%d')
    }
    
    print(f"Calculating distances for all records...")
    db_records = get_db_records()
    intermediate_data = calculate_distances_and_save(current_farmer, db_records)
    
    print(f"\nFiltering records (within 7km, last 30 days, same farm type)...")
    filtered_alerts = filter_records(intermediate_data, current_farmer)
    
    print(f"\nFiltered {len(filtered_alerts)} alerts for {current_farmer['user_id']}\n")
    
    # Print results
    for i, alert in enumerate(filtered_alerts, 1):
        print(f"[{i}] {alert['pincode']} - {alert['severity'].upper()} - {alert['reported_date']}")
        print(f"    {alert['problem_reported']}\n")
    print(filtered_alerts)
    # Save final output
    final_output = {
        "CURRENT_FARMER_ID": current_farmer['user_id'],
        "alerts": filtered_alerts
    }
    
    with open("final_output_nearby_disease_after_all_filters.json", 'w', encoding='utf-8') as f:
        json.dump(final_output, f, indent=4, ensure_ascii=False)
    
    print(f"✓ Saved final output to: final_output_nearby_disease_after_all_filters.json")


if __name__ == "__main__":
    main()
