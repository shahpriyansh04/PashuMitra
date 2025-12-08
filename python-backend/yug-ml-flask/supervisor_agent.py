"""
LangChain Agent Workflow for Nearby Disease Alerts
Uses chains and output parsers - no tool calling
"""

import json
import math
import requests
from datetime import datetime, timedelta
import re
from typing import List, Dict, Optional

from langchain_openai import ChatOpenAI
from langchain_core.prompts import PromptTemplate, ChatPromptTemplate
from langchain_classic.chains i
from langchain_core.output_parsers import PydanticOutputParser, ResponseSchema, StructuredOutputParser
from pydantic import BaseModel, Field
from dotenv import load_dotenv
load_dotenv()
import os 
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# ============================================================================
# Configuration
# ============================================================================

OPENAI_API_KEY = OPENAI_API_KEY
_nodejs_api_base_url = "http://localhost:3000/api"  # Update with your API base URL


# ============================================================================
# Pydantic Models for Output Parsing
# ============================================================================

class FarmerAnalysis(BaseModel):
    """Analysis of farmer's current situation"""
    farm_type: str = Field(description="Type of farm (e.g., pigs, poultry, cattle)")
    pincode: str = Field(description="Farmer's pincode")
    risk_level: str = Field(description="Overall risk assessment (low/medium/high)")
    analysis: str = Field(description="Brief analysis of farmer's situation")


class AlertSummary(BaseModel):
    """Summary of a disease alert"""
    pincode: str = Field(description="Alert location pincode")
    distance_km: float = Field(description="Distance from farmer in kilometers")
    severity: str = Field(description="Severity level of the alert")
    problem: str = Field(description="Disease or problem reported")
    days_ago: int = Field(description="Days since the alert was reported")
    risk_assessment: str = Field(description="Assessment of risk to farmer")


class FinalReport(BaseModel):
    """Final comprehensive report"""
    total_alerts: int = Field(description="Total number of nearby alerts")
    critical_alerts: int = Field(description="Number of critical/high severity alerts")
    overall_risk: str = Field(description="Overall risk level (low/medium/high/critical)")
    key_recommendations: List[str] = Field(description="List of key recommendations")
    summary: str = Field(description="Executive summary of the situation")


# ============================================================================
# Utility Functions
# ============================================================================

def load_alerts_db(filename: str = "nearby_disease_alerts_mockdb_input.json"):
    """
    Fetch disease alerts from Node.js API (sosdiseasealerts collection).
    Falls back to loading from file if API is not available.
    
    Returns:
        List of disease alert records, or empty list if error
    """
    try:
        # TODO: Add Node.js API endpoint for disease alerts
        url = f"{_nodejs_api_base_url}/disease-alerts/get-all"
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        print(response.json())
        return response.json()
    
    except FileNotFoundError:
        try:
            print("📊 Trying alternative filename...")
            db_records = load_alerts_db("nearby_disease_alerts_mockdb_input.json")
            print(f"✅ Loaded {len(db_records) if db_records else 0} alert records")
            return db_records if db_records else []
        except FileNotFoundError:
            print(f"⚠️ Warning: Could not find alerts database file")
            return []
    except Exception as e:
        print(f"⚠️ Error loading disease alerts: {str(e)}")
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
    
    try:
        response = requests.get(url, params=params, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            if data and len(data) > 0:
                return float(data[0]['lat']), float(data[0]['lon'])
    except Exception as e:
        print(f"Error fetching coordinates for {pincode}: {e}")
    
    return None, None


def haversine_distance(lat1, lon1, lat2, lon2):
    """Calculate distance in kilometers between two points"""
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    return c * 6371


def parse_date(date_string):
    """Parse date string in various formats"""
    if not date_string:
        return None
    try:
        date_match = re.match(r'(\d{4}-\d{2}-\d{2})', str(date_string))
        if date_match:
            date_part = date_match.group(1)
            return datetime.strptime(date_part, '%Y-%m-%d')
        return datetime.strptime(str(date_string), '%Y-%m-%d')
    except Exception as e:
        print(f"Warning: Could not parse date '{date_string}': {e}")
        return None


def get_filtered_alerts(farmer_pincode: str, farmer_farm_type: str, 
                       db_records: List[Dict], days_back: int = 30) -> List[Dict]:
    """Filter alerts based on distance, date, and farm type"""
    farmer_lat, farmer_lon = find_lat_long_details(farmer_pincode)
    if not farmer_lat or not farmer_lon:
        print(f"Error: Could not get coordinates for pincode {farmer_pincode}")
        return []
    
    cutoff_date = datetime.now() - timedelta(days=days_back)
    current_date = datetime.now()
    filtered = []
    
    for record in db_records:
        # Check farm type first (most efficient filter)
        if record['farm_type'] != farmer_farm_type:
            continue
        
        # Check date
        report_date = parse_date(record['reported_date'])
        if report_date is None or report_date < cutoff_date:
            continue
        
        # Calculate distance
        lat, lon = find_lat_long_details(record['pincode'])
        if not lat or not lon:
            continue
        
        distance = haversine_distance(farmer_lat, farmer_lon, lat, lon)
        distance_rounded = round(distance, 2)
        
        # Check if within 7km
        if distance_rounded <= 7.0:
            days_difference = (current_date - report_date).days
            alert = {
                "user_id": record['user_id'],
                "farm_type": record['farm_type'],
                "pincode": record['pincode'],
                "problem_reported": record['problem_reported'],
                "reported_date": record['reported_date'],
                "severity": record['severity'],
                "lat": lat,
                "long": lon,
                "distance_calculated_haversine": distance_rounded,
                "days_back_from_current": days_difference
            }
            filtered.append(alert)
    
    return filtered


# ============================================================================
# LangChain Agent Workflow
# ============================================================================

class DiseaseAlertAgent:
    """LangChain agent for analyzing nearby disease alerts"""
    
    def __init__(self, api_key: str):
        self.llm = ChatOpenAI(
            model="gpt-4",
            temperature=0.3,
            openai_api_key=api_key
        )
        
        # Initialize output parsers
        self.farmer_parser = PydanticOutputParser(pydantic_object=FarmerAnalysis)
        self.alert_parser = PydanticOutputParser(pydantic_object=AlertSummary)
        self.report_parser = PydanticOutputParser(pydantic_object=FinalReport)
        
        # Build chains
        self._build_chains()
    
    def _build_chains(self):
        """Build all LangChain chains"""
        
        # Chain 1: Analyze farmer's situation
        farmer_prompt = PromptTemplate(
            input_variables=["farmer_pincode", "farm_type", "alert_count"],
            template="""You are an agricultural disease expert. Analyze this farmer's situation:

Farmer Details:
- Farm Type: {farm_type}
- Pincode: {farmer_pincode}
- Nearby Alerts (within 7km, last 30 days): {alert_count}

Provide a brief analysis of the farmer's current risk situation.

{format_instructions}
""",
            partial_variables={"format_instructions": self.farmer_parser.get_format_instructions()}
        )
        
        self.farmer_analysis_chain = LLMChain(
            llm=self.llm,
            prompt=farmer_prompt,
            output_key="farmer_analysis"
        )
        
        # Chain 2: Analyze individual alerts
        alert_prompt = PromptTemplate(
            input_variables=["alert_data"],
            template="""You are an agricultural disease expert. Analyze this disease alert:

Alert Data:
{alert_data}

Assess the risk this alert poses and provide recommendations.

{format_instructions}
""",
            partial_variables={"format_instructions": self.alert_parser.get_format_instructions()}
        )
        
        self.alert_analysis_chain = LLMChain(
            llm=self.llm,
            prompt=alert_prompt,
            output_key="alert_analysis"
        )
        
        # Chain 3: Generate final report
        report_prompt = PromptTemplate(
            input_variables=["farmer_analysis", "all_alerts_summary", "alert_count"],
            template="""You are an agricultural disease expert. Create a comprehensive report:

Farmer Analysis:
{farmer_analysis}

All Alerts Summary:
{all_alerts_summary}

Total Alerts: {alert_count}

Generate a final comprehensive report with:
1. Overall risk assessment
2. Key recommendations for the farmer
3. Executive summary

{format_instructions}
""",
            partial_variables={"format_instructions": self.report_parser.get_format_instructions()}
        )
        
        self.report_chain = LLMChain(
            llm=self.llm,
            prompt=report_prompt,
            output_key="final_report"
        )
    
    def analyze_farmer_situation(self, farmer_pincode: str, farm_type: str, 
                                alert_count: int) -> FarmerAnalysis:
        """Step 1: Analyze farmer's overall situation"""
        print("\n" + "="*70)
        print("STEP 1: Analyzing Farmer Situation")
        print("="*70)
        
        result = self.farmer_analysis_chain.invoke({
            "farmer_pincode": farmer_pincode,
            "farm_type": farm_type,
            "alert_count": alert_count
        })
        
        parsed = self.farmer_parser.parse(result["farmer_analysis"])
        
        print(f"\n✓ Risk Level: {parsed.risk_level}")
        print(f"✓ Analysis: {parsed.analysis}")
        
        return parsed
    
    def analyze_alerts(self, alerts: List[Dict]) -> List[AlertSummary]:
        """Step 2: Analyze each alert individually"""
        print("\n" + "="*70)
        print("STEP 2: Analyzing Individual Alerts")
        print("="*70)
        
        analyzed_alerts = []
        
        for i, alert in enumerate(alerts, 1):
            print(f"\n[{i}/{len(alerts)}] Analyzing alert from {alert['pincode']}...")
            
            alert_data = f"""
- Pincode: {alert['pincode']}
- Distance: {alert['distance_calculated_haversine']} km
- Severity: {alert['severity']}
- Problem: {alert['problem_reported']}
- Days Ago: {alert['days_back_from_current']}
- Farm Type: {alert['farm_type']}
"""
            
            result = self.alert_analysis_chain.invoke({
                "alert_data": alert_data
            })
            
            parsed = self.alert_parser.parse(result["alert_analysis"])
            analyzed_alerts.append(parsed)
            
            print(f"  → Risk: {parsed.risk_assessment}")
        
        return analyzed_alerts
    
    def generate_final_report(self, farmer_analysis: FarmerAnalysis, 
                             alert_summaries: List[AlertSummary]) -> FinalReport:
        """Step 3: Generate comprehensive final report"""
        print("\n" + "="*70)
        print("STEP 3: Generating Final Report")
        print("="*70)
        
        # Count critical alerts
        critical_count = sum(1 for a in alert_summaries 
                           if 'high' in a.severity.lower() or 'critical' in a.severity.lower())
        
        # Create summary of all alerts
        all_alerts_text = "\n\n".join([
            f"Alert {i+1}:\n"
            f"- Location: {a.pincode} ({a.distance_km} km away)\n"
            f"- Severity: {a.severity}\n"
            f"- Problem: {a.problem}\n"
            f"- Days Ago: {a.days_ago}\n"
            f"- Risk: {a.risk_assessment}"
            for i, a in enumerate(alert_summaries)
        ])
        
        result = self.report_chain.invoke({
            "farmer_analysis": farmer_analysis.json(),
            "all_alerts_summary": all_alerts_text,
            "alert_count": len(alert_summaries)
        })
        
        parsed = self.report_parser.parse(result["final_report"])
        
        print(f"\n✓ Overall Risk: {parsed.overall_risk}")
        print(f"✓ Critical Alerts: {parsed.critical_alerts}/{parsed.total_alerts}")
        
        return parsed
    
    def run_workflow(self, farmer_pincode: str, farm_type: str, 
                    db_records: List[Dict]) -> Dict:
        """Execute the complete agent workflow"""
        print("\n" + "="*70)
        print("DISEASE ALERT AGENT WORKFLOW")
        print("="*70)
        print(f"Farmer: {farm_type} farm at {farmer_pincode}")
        
        # Get filtered alerts
        print("\nFiltering alerts (7km radius, 30 days, same farm type)...")
        alerts = get_filtered_alerts(farmer_pincode, farm_type, db_records)
        print(f"Found {len(alerts)} relevant alerts")
        
        if len(alerts) == 0:
            print("\n✓ No nearby disease alerts found. Farm is safe!")
            return {
                "status": "safe",
                "alerts": [],
                "report": None
            }
        
        # Step 1: Analyze farmer situation
        farmer_analysis = self.analyze_farmer_situation(
            farmer_pincode, farm_type, len(alerts)
        )
        
        # Step 2: Analyze individual alerts
        alert_summaries = self.analyze_alerts(alerts)
        
        # Step 3: Generate final report
        final_report = self.generate_final_report(farmer_analysis, alert_summaries)
        
        # Compile results
        result = {
            "status": "alerts_found",
            "farmer_analysis": farmer_analysis.dict(),
            "alerts": [a.dict() for a in alert_summaries],
            "final_report": final_report.dict(),
            "raw_alerts": alerts
        }
        
        return result
    
    def print_final_output(self, result: Dict):
        """Print formatted final output"""
        print("\n" + "="*70)
        print("FINAL REPORT")
        print("="*70)
        
        if result["status"] == "safe":
            print("\n✅ NO ALERTS: Your farm area is currently safe!")
            return
        
        report = result["final_report"]
        
        print(f"\n📊 SUMMARY")
        print(f"   Total Alerts: {report['total_alerts']}")
        print(f"   Critical Alerts: {report['critical_alerts']}")
        print(f"   Overall Risk: {report['overall_risk'].upper()}")
        
        print(f"\n📝 EXECUTIVE SUMMARY")
        print(f"   {report['summary']}")
        
        print(f"\n⚠️  KEY RECOMMENDATIONS")
        for i, rec in enumerate(report['key_recommendations'], 1):
            print(f"   {i}. {rec}")
        
        print(f"\n📍 NEARBY ALERTS")
        for i, alert in enumerate(result['alerts'], 1):
            print(f"\n   [{i}] {alert['pincode']} - {alert['severity'].upper()}")
            print(f"       Distance: {alert['distance_km']} km")
            print(f"       Problem: {alert['problem']}")
            print(f"       Days Ago: {alert['days_ago']}")
            print(f"       Risk: {alert['risk_assessment']}")


# ============================================================================
# Main Execution
# ============================================================================

def main():
    """Main execution function"""
    
    # Current farmer details
    farmer_pincode = "400001"
    farm_type = "pigs"
    
    print("🌾 Nearby Disease Alert System")
    print("="*70)
    
    # Load alerts database
    print("\n📊 Loading disease alerts database...")
    db_records = load_alerts_db()
    print(f"✓ Loaded {len(db_records)} records")
    
    # Initialize agent
    print("\n🤖 Initializing LangChain agent...")
    agent = DiseaseAlertAgent(api_key=OPENAI_API_KEY)
    print("✓ Agent ready")
    
    # Run workflow
    result = agent.run_workflow(farmer_pincode, farm_type, db_records)
    
    agent.print_final_output(result)
    
    output_file = "langchain_agent_output.json"
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(result, f, indent=4, ensure_ascii=False)
    
    print(f"\n💾 Results saved to: {output_file}")
    print("\n✅ Workflow completed successfully!")


if __name__ == "__main__":
    main()