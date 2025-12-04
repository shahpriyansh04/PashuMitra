import json
import math
import requests
from datetime import datetime, timedelta


def load_alerts_db(filename: str = "nearby_disease_alerts_mockdb_input.json"):
    """Load the mock database JSON file"""
    with open(filename, 'r', encoding='utf-8') as f:
        return json.load(f)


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
    
    # Save intermediate file
    with open("intermediate_distance_calc_for_each_input_mockdb.json", 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=4, ensure_ascii=False)
    
    print(f"\n✓ Saved intermediate results to: intermediate_distance_calc_for_each_input_mockdb.json")
    
    return results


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
        report_date = datetime.strptime(record['reported_date'], '%Y-%m-%d')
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
        "farm_type": "pigs",
        "pincode": "400001",
        "current_date": datetime.now().strftime('%Y-%m-%d')
    }
    
    print(f"Loading alerts database...")
    db_records = load_alerts_db()
    print(f"Loaded {len(db_records)} records\n")
    
    print(f"Calculating distances for all records...")
    intermediate_data = calculate_distances_and_save(current_farmer, db_records)
    
    print(f"\nFiltering records (within 7km, last 30 days, same farm type)...")
    filtered_alerts = filter_records(intermediate_data, current_farmer)
    
    print(f"\nFiltered {len(filtered_alerts)} alerts for {current_farmer['user_id']}\n")
    
    # Print results
    for i, alert in enumerate(filtered_alerts, 1):
        print(f"[{i}] {alert['pincode']} - {alert['severity'].upper()} - {alert['reported_date']}")
        print(f"    {alert['problem_reported']}\n")
    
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
