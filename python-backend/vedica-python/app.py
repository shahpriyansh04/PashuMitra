"""
PRISM-Vet Disease Detection System
Flask API for the Expert System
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
    Main disease analysis endpoint
    """
    try:
        if not request.is_json:
            return jsonify({"error": "Content-Type must be application/json", "status": "failed"}), 400
        
        input_data = request.get_json()
        
        # Basic validation
        if "animal_type" not in input_data:
            return jsonify({"error": "Missing required field: animal_type", "status": "failed"}), 400
        
        # Run analysis
        result = engine.analyze(input_data)
        
        # Add recommendation text to the primary suspect if present
        if result.get("primary_suspect"):
            suspect = result["primary_suspect"]
            suspect["recommendation"] = get_action_plan(suspect["disease_id"], suspect["confidence"])
            
            # Format symptoms for frontend display
            # The engine returns [{'desc': '...', 'weight': ...}]
            # We want just the strings
            suspect["display_symptoms"] = [i["desc"] for i in suspect["triggered_indicators"]]

        return jsonify(result), 200
        
    except Exception as e:
        error_trace = traceback.format_exc()
        print(f"ERROR: {error_trace}")
        return jsonify({
            "error": str(e),
            "status": "failed",
            "timestamp": datetime.now().isoformat()
        }), 500

@app.route('/batch-analyze', methods=['POST'])
def batch_analyze():
    try:
        data = request.get_json()
        analyses = data.get("analyses", [])
        results = []
        for idx, item in enumerate(analyses):
            try:
                res = engine.analyze(item)
                res["index"] = idx
                results.append(res)
            except Exception as e:
                results.append({"index": idx, "status": "failed", "error": str(e)})
        
        return jsonify({
            "status": "success",
            "results": results,
            "timestamp": datetime.now().isoformat()
        }), 200
    except Exception as e:
         return jsonify({"error": str(e), "status": "failed"}), 500

def get_action_plan(disease_id, confidence):
    """Simple rule-based action plan based on confidence"""
    if confidence >= 70:
        return "CRITICAL: Immediate isolation and veterinary notification required."
    elif confidence >= 40:
        return "HIGH RISK: Isolate suspect animals and monitor flock closely."
    else:
        return "MONITOR: Continue observation and maintain biosecurity."

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
