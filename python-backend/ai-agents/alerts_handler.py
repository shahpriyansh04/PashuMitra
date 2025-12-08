"""
Alerts Handler - Manages disease alerts and forecasting
Uses API first, falls back to local file
"""
import json
import math
import requests
from datetime import datetime, timedelta
from typing import Optional, Dict, List
from config import Config


class AlertsHandler:
    """Handle disease alerts and community reports"""
    
    def __init__(self, api_base_url: str = None, db_file: str = None):
        self.api_base_url = api_base_url or Config.NODEJS_API_BASE_URL
        self.db_file = db_file or Config.ALERTS_FALLBACK_FILE
        self.output_file = Config.ALERTS_OUTPUT_FILE
        self.distance_km = Config.ALERTS_DISTANCE_KM
        self.days_back_default = Config.ALERTS_DAYS_BACK
    
    def handle(self, query: str, pincode: str = None, farm_type: str = "pigs", 
               days_back: int = None, **kwargs) -> str:
        """Main handler for alerts queries"""
        # Use default days_back from config if not provided
        if days_back is None:
            days_back = self.days_back_default
            
        # Extract pincode from kwargs or query if not provided
        if not pincode:
            pincode = self._extract_pincode_from_query(query)
        
        if not pincode:
            return ("⚠️ Please provide a pincode to check disease alerts.\n"
                   "Example: 'Show alerts for pincode 400001'")
        
        return self.get_nearby_alerts(pincode, farm_type, days_back)
    
    def _extract_pincode_from_query(self, query: str) -> Optional[str]:
        """Extract 6-digit pincode from query"""
        import re
        match = re.search(r'\b\d{6}\b', query)
        return match.group(0) if match else None
    
    def get_nearby_alerts(self, pincode: str, farm_type: str = "pigs", 
                         days_back: int = None) -> str:
        """Get nearby disease alerts with all filters applied"""
        if days_back is None:
            days_back = self.days_back_default
            
        try:
            # Load database (tries API first, then file)
            db_records = self._load_database()
            if not db_records:
                return "❌ No alerts database found (API unavailable and no local file)"
            
            # Get farmer coordinates
            farmer_lat, farmer_lon = self._get_coordinates(pincode)
            if not farmer_lat or not farmer_lon:
                return f"❌ Could not find coordinates for pincode {pincode}"
            
            # Calculate distances and filter
            filtered_alerts = self._process_alerts(
                db_records, pincode, farmer_lat, farmer_lon, 
                farm_type, days_back
            )
            
            # Save results
            self._save_results(filtered_alerts, pincode, farm_type, days_back)
            
            # Format response
            return self._format_response(filtered_alerts, pincode, farm_type, days_back)
            
        except Exception as e:
            return f"❌ Error processing alerts: {str(e)}"
    
    def _load_database(self) -> List[Dict]:
        """Load alerts database from API or fallback to file"""
        # Try API first
        alerts = self._get_disease_alerts_from_api()
        if alerts:
            return alerts
        
        # Fallback to file
        print("⚠️ API unavailable, falling back to local file...")
        try:
            with open(self.db_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
                print(f"✅ Loaded {len(data)} alerts from file: {self.db_file}")
                return data
        except FileNotFoundError:
            print(f"❌ File not found: {self.db_file}")
            return []
        except Exception as e:
            print(f"❌ Error loading file: {str(e)}")
            return []
    
    def _get_disease_alerts_from_api(self) -> List[Dict]:
        """
        Fetch disease alerts from Node.js API (sosdiseasealerts collection).
        
        Returns:
            List of disease alert records, or empty list if error
        """
        if not self.api_base_url:
            return []
            
        try:
            url = f"{self.api_base_url}/sosdiseasealerts/get-all"
            print(f"🌐 Fetching disease alerts from API: {url}")
            
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            
            api_response = response.json()
            
            # Handle API response format: {'success': True, 'data': [...], 'message': '...'}
            if isinstance(api_response, dict):
                if api_response.get('success') and 'data' in api_response:
                    data = api_response['data']
                    print(f"✅ Loaded {len(data)} alert records from API")
                    
                    # Transform API format to internal format
                    transformed_alerts = []
                    for record in data:
                        try:
                            # Parse ISO date format to YYYY-MM-DD
                            reported_date = record.get('reported_date', '')
                            if 'T' in reported_date:  # ISO format
                                date_obj = datetime.fromisoformat(reported_date.replace('Z', '+00:00'))
                                reported_date = date_obj.strftime('%Y-%m-%d')
                            
                            transformed_alert = {
                                'user_id': record.get('user_id', 'UNKNOWN'),
                                'farm_type': record.get('farm_type', '').lower(),
                                'pincode': record.get('pincode', ''),
                                'problem_reported': record.get('problem_reported', 'No description'),
                                'reported_date': reported_date,
                                'severity': record.get('severity', 'unknown').lower(),
                                '_id': record.get('_id', '')  # Keep original ID
                            }
                            transformed_alerts.append(transformed_alert)
                        except Exception as e:
                            print(f"⚠️ Error transforming record {record.get('_id', 'unknown')}: {str(e)}")
                            continue
                    
                    print(f"✅ Transformed {len(transformed_alerts)} alerts")
                    return transformed_alerts
                else:
                    print(f"⚠️ API returned success=False or no data field")
                    return []
            else:
                print(f"⚠️ Unexpected API response format")
                return []
        
        except requests.exceptions.ConnectionError:
            print(f"⚠️ Could not connect to API")
            return []
        except requests.exceptions.Timeout:
            print(f"⚠️ API request timeout")
            return []
        except requests.exceptions.RequestException as e:
            print(f"⚠️ API request failed: {str(e)}")
            return []
        except Exception as e:
            print(f"⚠️ Error fetching from API: {str(e)}")
            return []
    
    def _get_coordinates(self, pincode: str) -> tuple:
        """Get latitude and longitude for pincode"""
        url = "https://nominatim.openstreetmap.org/search"
        params = {
            'postalcode': pincode,
            'country': 'India',
            'format': 'json'
        }
        headers = {'User-Agent': 'FarmDiseaseAlert/1.0'}
        
        try:
            response = requests.get(url, params=params, headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if data and len(data) > 0:
                    return float(data[0]['lat']), float(data[0]['lon'])
        except Exception as e:
            print(f"⚠️ Error getting coordinates for {pincode}: {str(e)}")
        
        return None, None
    
    def _haversine_distance(self, lat1: float, lon1: float, 
                           lat2: float, lon2: float) -> float:
        """Calculate distance in km using Haversine formula"""
        lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        
        return c * 6371  # Earth radius in km
    
    def _process_alerts(self, db_records: List[Dict], pincode: str,
                       farmer_lat: float, farmer_lon: float,
                       farm_type: str, days_back: int) -> List[Dict]:
        """Process and filter alerts"""
        cutoff_date = datetime.now() - timedelta(days=days_back)
        current_date = datetime.now()
        filtered = []
        
        print(f"\n🔍 Processing {len(db_records)} alerts...")
        print(f"   - Farmer location: {pincode} ({farmer_lat:.4f}, {farmer_lon:.4f})")
        print(f"   - Looking for: {farm_type} farms within {self.distance_km}km")
        print(f"   - Date range: Last {days_back} days (since {cutoff_date.strftime('%Y-%m-%d')})")
        
        for record in db_records:
            try:
                # Get coordinates
                record_pincode = record.get('pincode', '')
                if not record_pincode:
                    continue
                    
                lat, lon = self._get_coordinates(record_pincode)
                if not lat or not lon:
                    print(f"   ⚠️ Skipping {record_pincode} - no coordinates")
                    continue
                
                # Calculate distance
                distance = self._haversine_distance(farmer_lat, farmer_lon, lat, lon)
                distance = round(distance, 2)
                
                # Filter: within configured distance
                if distance > self.distance_km:
                    print(f"   ❌ {record_pincode}: {distance}km away (too far)")
                    continue
                
                # Filter: within date range
                report_date_str = record.get('reported_date', '')
                if not report_date_str:
                    print(f"   ⚠️ Skipping - no reported_date")
                    continue
                    
                report_date = datetime.strptime(report_date_str, '%Y-%m-%d')
                if report_date < cutoff_date:
                    print(f"   ❌ {record_pincode}: {report_date_str} (too old)")
                    continue
                
                # Filter: same farm type
                record_farm_type = record.get('farm_type', '').lower()
                if record_farm_type != farm_type.lower():
                    print(f"   ❌ {record_pincode}: {record_farm_type} farm (looking for {farm_type})")
                    continue
                
                # Calculate days back
                days_diff = (current_date - report_date).days
                
                # Build alert object
                alert = {
                    "user_id": record.get('user_id', 'UNKNOWN'),
                    "farm_type": record.get('farm_type', farm_type),
                    "pincode": record_pincode,
                    "problem_reported": record.get('problem_reported', 'No description'),
                    "reported_date": report_date_str,
                    "severity": record.get('severity', 'unknown'),
                    "lat": lat,
                    "long": lon,
                    "distance_km": distance,
                    "days_ago": days_diff,
                    "_id": record.get('_id', '')
                }
                filtered.append(alert)
                print(f"   ✅ {record_pincode}: {distance}km away, {days_diff} days ago, {alert['severity']} severity")
                
            except Exception as e:
                print(f"   ⚠️ Error processing record: {str(e)}")
                continue
        
        # Sort by distance
        filtered.sort(key=lambda x: x['distance_km'])
        print(f"\n✅ Found {len(filtered)} matching alerts after all filters\n")
        return filtered
    
    def _save_results(self, alerts: List[Dict], pincode: str, 
                     farm_type: str, days_back: int):
        """Save filtered results to JSON"""
        output = {
            "pincode": pincode,
            "farm_type": farm_type,
            "distance_km": self.distance_km,
            "days_back": days_back,
            "timestamp": datetime.now().isoformat(),
            "total_alerts": len(alerts),
            "alerts": alerts
        }
        
        try:
            with open(self.output_file, 'w', encoding='utf-8') as f:
                json.dump(output, f, indent=4, ensure_ascii=False)
            print(f"💾 Saved results to: {self.output_file}")
        except Exception as e:
            print(f"⚠️ Could not save results: {str(e)}")
    
    def _format_response(self, alerts: List[Dict], pincode: str,
                        farm_type: str, days_back: int) -> str:
        # """Format alerts as user-friendly text"""
        # if len(alerts) == 0:
        #     return (f"✅ Good news! No disease alerts found within {self.distance_km}km of pincode {pincode} "
        #            f"for {farm_type} farms in the last {days_back} days.")
        
        # response = (f"⚠️ Found {len(alerts)} disease alert(s) within {self.distance_km}km of pincode {pincode} "
        #            f"for {farm_type} farms:\n\n")
        
        # for i, alert in enumerate(alerts, 1):
        #     # Handle different severity values (including 'critical')
        #     severity_emoji = {
        #         "critical": "🔴",
        #         "high": "🔴",
        #         "medium": "🟡",
        #         "low": "🟢"
        #     }.get(alert['severity'].lower(), "⚪")
            
        #     response += f"{severity_emoji} Alert {i}:\n"
        #     response += f"  📍 Location: Pincode {alert['pincode']} ({alert['distance_km']} km away)\n"
        #     response += f"  📅 Date: {alert['reported_date']} ({alert['days_ago']} days ago)\n"
        #     response += f"  ⚠️ Severity: {alert['severity'].upper()}\n"
        #     response += f"  🦠 Problem: {alert['problem_reported']}\n"
        #     response += f"  🏭 Farm Type: {alert['farm_type']}\n"
        #     if alert.get('_id'):
        #         response += f"  🔖 Alert ID: {alert['_id']}\n"
        #     response += "\n"
        
        # response += f"💾 Detailed results saved to: {self.output_file}"
        return response


if __name__ == "__main__":
    # Test the handler
    print("="*80)
    print("Testing Alerts Handler with API + File Fallback")
    print("="*80)
    
    # Validate config
    Config.validate()
    
    print("\n" + "-"*80)
    
    # Initialize handler (uses config automatically)
    handler = AlertsHandler()
    
    # Option 1: Override API URL
    # handler = AlertsHandler(api_base_url="https://your-api.com/api")
    
    # Option 2: File-only mode (disable API)
    # handler = AlertsHandler(api_base_url="")
    
    print("\n" + "-"*80)
    print("Test 1: With pincode parameter")
    print("-"*80)
    response = handler.handle(
        "Show me disease alerts",
        pincode="400001",
        farm_type="pigs"
    )
    print(response)
    
    print("\n" + "="*80)
    print("Test 2: Extract pincode from query")
    print("="*80)
    response = handler.handle(
        "Are there any disease alerts near pincode 110001?",
        farm_type="poultry"
    )
    print(response)