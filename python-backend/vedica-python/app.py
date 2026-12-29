"""
PRISM-Vet Disease Detection System
Flask API for the Expert System
"""

import os
from datetime import datetime

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

load_dotenv()

from disease_engine import PRISMVetEngine  # noqa: E402  (reads its settings from the environment)

app = Flask(__name__)
CORS(
    app,
    origins=[o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()],
    allow_headers=["Content-Type", "x-gemini-key"],
)

# Initialize the disease detection engine
engine = PRISMVetEngine()


def request_key():
    """The user's Gemini key, then the server's. Only passed on, never stored or logged."""
    return request.headers.get("x-gemini-key", "").strip() or os.getenv("GEMINI_API_KEY", "")


@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "gemini": bool(os.getenv("GEMINI_API_KEY")),
        "timestamp": datetime.now().isoformat()
    })


@app.route('/analyze', methods=['POST'])
def analyze():
    """
    Main disease analysis endpoint
    """
    input_data = request.get_json(silent=True)
    if not isinstance(input_data, dict):
        return jsonify({"error": "Content-Type must be application/json", "status": "failed"}), 400
    if "animal_type" not in input_data:
        return jsonify({"error": "Missing required field: animal_type", "status": "failed"}), 400

    result = engine.analyze(input_data, request_key())
    if result["status"] == "failed":
        return jsonify(result), 400

    # Flatten the top disease and add what to do about it
    if result.get("primary_suspect"):
        disease_id, suspect = result["primary_suspect"]
        result["primary_suspect"] = {
            "disease_id": disease_id,
            **suspect,
            "recommendation": get_action_plan(suspect["confidence"]),
            "display_symptoms": [i["description"] for i in suspect["triggered_indicators"]],
        }
    return jsonify(result), 200


@app.route('/batch-analyze', methods=['POST'])
def batch_analyze():
    data = request.get_json(silent=True) or {}
    results = []
    for idx, item in enumerate(data.get("analyses", [])):
        try:
            results.append({**engine.analyze(item, request_key()), "index": idx})
        except (KeyError, TypeError, ValueError, AttributeError) as error:
            results.append({"index": idx, "status": "failed", "error": f"Invalid farm log: {error}"})
    return jsonify({
        "status": "success",
        "results": results,
        "timestamp": datetime.now().isoformat()
    }), 200


@app.errorhandler(Exception)
def unexpected_error(error):
    code = getattr(error, "code", 500)
    if code == 500:
        app.logger.exception("Analysis failed")
    return jsonify({"error": "Invalid farm log or internal error" if code == 500 else str(error), "status": "failed"}), code


def get_action_plan(confidence):
    """Simple rule-based action plan based on confidence"""
    if confidence >= 70:
        return "CRITICAL: Immediate isolation and veterinary notification required."
    elif confidence >= 40:
        return "HIGH RISK: Isolate suspect animals and monitor flock closely."
    else:
        return "MONITOR: Continue observation and maintain biosecurity."


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=int(os.getenv("PORT", "5001")))
