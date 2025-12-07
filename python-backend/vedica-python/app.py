"""
Expert system baddieee hahahahah
Disease Detection System for Smart India Hackathon
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from disease_engine import PRISMVetEngine
from datetime import datetime
import traceback

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend integration

# Initialize the disease detection engine
engine = PRISMVetEngine()


def format_response_simple(analysis_result):
    """Convert complex analysis to simple, clear format"""
    
    if analysis_result["status"] != "success":
        return analysis_result
    
    # Get primary suspect
    primary = analysis_result["primary_suspect"]
    disease_id = primary[0]
    disease_data = primary[1]
    
    # Build explanation from triggered indicators
    explanation_parts = []
    for indicator in disease_data["triggered_indicators"][:5]:  # Top 5 reasons
        explanation_parts.append(indicator["description"])
    
    # Create simple response
    simple_response = {
        "status": "success",
        "timestamp": analysis_result["timestamp"],
        "animal_type": analysis_result["animal_type"],
        "is_gemini": "yes",  # Morbidity normalized through Gemini
        
        # MAIN RESULT - What the farmer needs to see
        "primary_diagnosis": {
            "disease_id": disease_id,
            "disease_name": disease_data["name"],
            "confidence_percent": disease_data["confidence"],
            "risk_level": analysis_result["risk_level"],
            "key_symptoms_detected": explanation_parts,
            "recommendation": get_recommendation(disease_id, disease_data["confidence"])
        },
    }
    
    # After getting primary diagnosis, check if farm is healthy
    if disease_data["confidence"] < 15:
        simple_response["primary_diagnosis"] = {
            "disease_id": "none",
            "disease_name": "No Disease Detected",
            "confidence_percent": 0,
            "risk_level": "HEALTHY",
            "key_symptoms_detected": [],
            "recommendation": "Farm conditions appear normal. Continue routine monitoring and maintain biosecurity practices."
        }
    
    simple_response["technical_details"] = {
        
        # OPTIONAL - For technical users or vets
        "technical_details": {
            "alternative_diagnoses": [
                {
                    "disease_name": item[1]["name"],
                    "confidence_percent": item[1]["confidence"]
                }
                for item in analysis_result["differential_diagnosis"][1:4]  # Next 3
            ],
            "all_disease_scores": analysis_result["all_scores"],
            "input_summary": analysis_result["input_summary"]
        }
    }
    
    return simple_response


def get_recommendation(disease_id, confidence):
    """Get action recommendation based on disease and confidence"""
    
    high_risk_diseases = ["avian_influenza", "african_swine_fever", "foot_and_mouth_disease"]
    
    if confidence >= 70:
        if disease_id in high_risk_diseases:
            return "IMMEDIATE ACTION REQUIRED: Isolate affected animals, contact veterinary authorities immediately, implement strict biosecurity measures."
        else:
            return "URGENT: Consult veterinarian immediately, separate sick animals, improve hygiene and environmental conditions."
    elif confidence >= 50:
        return "MONITOR CLOSELY: Observe animals carefully, document symptoms, prepare to contact veterinarian if symptoms worsen."
    else:
        return "CAUTION: Some concerning symptoms detected. Continue monitoring and maintain good farm hygiene practices."


@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.now().isoformat()
    })


@app.route('/analyze', methods=['POST'])
def analyze():
    """
    Main disease analysis endpoint - analyzes 3-day farm logs
    
    Expected JSON Input:
    {
        "animal_type": "poultry" or "pig",
        "farm_id": "optional",
        "shed_id": "optional",
        "data_period": {
            "start_date": "YYYY-MM-DD",
            "end_date": "YYYY-MM-DD",
            "days": 3
        },
        "sensor_data": [
            {
                "date": "YYYY-MM-DD",
                "time": "HH:MM",
                "temperature": float (°C),
                "humidity": float (%),
                "water_level": float (cms or units)
            },
            ... (typically 2 readings per day for 3 days)
        ],
        "mortality": [
            {
                "date": "YYYY-MM-DD",
                "count": int,
                "disposal_method": string,
                "mortality_percent": float
            },
            ...
        ],
        "disease_report": [
            {
                "location": "poultry_shed_1 | pig_pen_1 | etc",
                "disease_name": string,
                "date": "YYYY-MM-DD",
                "time": "HH:MM"
            },
            ... (veterinary confirmed cases - 100% confidence)
        ],
        "morbidity": [
            {
                "date": "YYYY-MM-DD",
                "observations": [list of symptom strings]
            },
            ...
        ],
        "egg_production": [
            {
                "date": "YYYY-MM-DD",
                "count_status": "low" | "medium" | "high",
                "defect_noticed": boolean
            },
            ... (poultry only)
        ],
        "cctv_activity": [
            {
                "date": "YYYY-MM-DD",
                "time": "HH:MM",
                "activity_detected": "huddling" | "normal"
            },
            ...
        ],
        "microphone_audio": [
            {
                "date": "YYYY-MM-DD",
                "time": "HH:MM",
                "audio_pattern": "noisy_coughing" | "healthy"
            },
            ... (poultry respiratory monitoring)
        ]
    }
    
    Returns:
        JSON with disease probabilities, confirmed diseases, and recommendations
    """
    try:
        # Validate request
        if not request.is_json:
            return jsonify({
                "error": "Content-Type must be application/json",
                "status": "failed"
            }), 400
        
        input_data = request.get_json()
        
        # Validate required fields
        if "animal_type" not in input_data:
            return jsonify({
                "error": "Missing required field: animal_type",
                "status": "failed"
            }), 400
        
        # At least one data source should be present
        has_data = any([
            input_data.get("sensor_data"),
            input_data.get("mortality"),
            input_data.get("morbidity"),
            input_data.get("disease_report")
        ])
        
        if not has_data:
            return jsonify({
                "error": "At least one data source must be provided (sensor_data, mortality, morbidity, or disease_report)",
                "status": "failed"
            }), 400
        
        # Run disease detection analysis
        result = engine.analyze(input_data)
        
        # Convert to simple format
        simple_result = format_response_simple(result)
        
        # Add request metadata
        simple_result["request_id"] = datetime.now().strftime("%Y%m%d%H%M%S")
        if "farm_id" in input_data:
            simple_result["farm_id"] = input_data["farm_id"]
        if "shed_id" in input_data:
            simple_result["shed_id"] = input_data["shed_id"]
        
        # Add confirmed diseases if present
        if result.get("confirmed_diseases"):
            simple_result["confirmed_diseases"] = result["confirmed_diseases"]
        
        return jsonify(simple_result), 200
        
    except Exception as e:
        # Log error and return graceful error response
        error_trace = traceback.format_exc()
        print(f"ERROR in /analyze endpoint: {error_trace}")
        
        return jsonify({
            "error": str(e),
            "status": "failed",
            "timestamp": datetime.now().isoformat()
        }), 500


@app.route('/batch-analyze', methods=['POST'])
def batch_analyze():
    """
    Batch analysis endpoint for multiple farm inputs
    
    Expected JSON Input:
    {
        "analyses": [
            { ... same structure as /analyze ... },
            { ... },
            ...
        ]
    }
    """
    try:
        if not request.is_json:
            return jsonify({
                "error": "Content-Type must be application/json",
                "status": "failed"
            }), 400
        
        data = request.get_json()
        analyses = data.get("analyses", [])
        
        if not analyses:
            return jsonify({
                "error": "No analyses provided",
                "status": "failed"
            }), 400
        
        results = []
        for idx, input_data in enumerate(analyses):
            try:
                result = engine.analyze(input_data)
                result["index"] = idx
                results.append(result)
            except Exception as e:
                results.append({
                    "index": idx,
                    "status": "failed",
                    "error": str(e)
                })
        
        return jsonify({
            "status": "success",
            "total_analyses": len(analyses),
            "results": results,
            "timestamp": datetime.now().isoformat()
        }), 200
        
    except Exception as e:
        error_trace = traceback.format_exc()
        print(f"ERROR in /batch-analyze endpoint: {error_trace}")
        
        return jsonify({
            "error": str(e),
            "status": "failed",
            "timestamp": datetime.now().isoformat()
        }), 500


if __name__ == '__main__':
    print("=" * 60)
    print("PRISM-Vet Disease Detection System")
    print("=" * 60)
    print("System Status: ONLINE")
    print("Server running on: http://127.0.0.1:5001")
    print("=" * 60)
    print("\nAvailable Endpoints:")
    print("  GET  /          - System information")
    print("  GET  /health    - Health check")
    print("  POST /analyze   - Single disease analysis")
    print("  POST /batch-analyze - Multiple analyses")
    print("=" * 60)
    
    app.run(debug=True, host='0.0.0.0', port=5001)