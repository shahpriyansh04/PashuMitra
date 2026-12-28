"""
PRISM-Vet Disease Detection Engine
Multi-Criteria Weighted Rule-Based Expert System with LLM-Powered Symptom Normalization
Processes 3-day historical farm logs with sensor data, mortality, morbidity, and CCTV analysis
"""

from disease_rules import DISEASE_RULES, REFERENCE_RANGES
from symptom_normalizer import GEMINI_MODEL, gemini_client, get_normalizer, provider_message
from datetime import datetime
from statistics import mean


class PRISMVetEngine:
    """
    Probabilistic Risk Inference System for Monitoring Veterinary Early-Warning Threats
    Analyzes 3-day farm logs to detect disease patterns
    """

    def __init__(self):
        self.disease_rules = DISEASE_RULES
        self.reference_ranges = REFERENCE_RANGES
        self.symptom_normalizer = get_normalizer()

    def analyze(self, input_data, api_key=""):
        """
        Main analysis function - performs differential diagnosis on 3-day logs

        Args:
            input_data (dict): 3-day farm logs with sensor data, mortality, morbidity, etc.

        Returns:
            dict: Analysis results with disease probabilities and explanations
        """
        animal_type = input_data.get("animal_type", "").lower()

        if animal_type not in ["poultry", "pig"]:
            return {
                "error": "Invalid animal_type. Must be 'poultry' or 'pig'",
                "status": "failed"
            }

        # Check for disease reports (100% confidence if vet reported)
        disease_reports = input_data.get("disease_report", [])
        confirmed_diseases = []

        if disease_reports:
            for report in disease_reports:
                if report.get("disease_name"):
                    confirmed_diseases.append({
                        "name": report["disease_name"],
                        "confidence": 100.0,
                        "source": "veterinary_report",
                        "date": report.get("date", ""),
                        "location": report.get("location", "")
                    })

        # Normalize and extract features from 3-day data
        warnings = []
        features = self._extract_features(input_data, api_key, warnings)

        disease_scores = {}
        explanations = {}

        for disease_id, disease_data in self.disease_rules.items():
            if disease_data["animal_type"] == animal_type:
                score, explanation = self._score_disease(disease_id, disease_data, features)
                confidence = round(score * 100, 2)
                disease_scores[disease_id] = {
                    "name": disease_data["name"],
                    "confidence": confidence,
                    "raw_score": score,
                    "triggered_indicators": explanation
                }
                explanations[disease_id] = explanation

        # Rank diseases by confidence
        ranked_diseases = sorted(
            disease_scores.items(),
            key=lambda x: x[1]["confidence"],
            reverse=True
        )

        # Determine risk level
        top_confidence = ranked_diseases[0][1]["confidence"] if ranked_diseases else 0
        risk_level = self._determine_risk_level(top_confidence)

        # Generate recovery plan for top disease if not healthy
        recovery_plan = None
        if input_data.get("include_recovery_plan", True) and ranked_diseases and top_confidence >= 15:  # Not healthy
            top_disease = ranked_diseases[0]
            disease_name = top_disease[1]["name"]
            triggered_indicators = top_disease[1]["triggered_indicators"]

            recovery_plan = self._generate_recovery_plan(
                disease_name,
                top_confidence,
                animal_type,
                triggered_indicators,
                api_key,
                warnings
            )

        result = {
            "status": "success",
            "timestamp": datetime.now().isoformat(),
            "animal_type": animal_type,
            "data_period": input_data.get("data_period", {}),
            "risk_level": risk_level,
            "confirmed_diseases": confirmed_diseases if confirmed_diseases else None,
            "primary_suspect": ranked_diseases[0] if ranked_diseases else None,
            "differential_diagnosis": ranked_diseases[:3],  # Top 3
            "all_scores": disease_scores,
            "input_summary": self._summarize_inputs(features),
            "warnings": warnings
        }

        # Add recovery plan if generated
        if recovery_plan:
            result["recovery_plan"] = recovery_plan

        return result

    def _extract_features(self, input_data, api_key, warnings):
        """
        Extract and normalize all features from 3-day log data
        Calculates trends, averages, and detects abnormal patterns
        """
        animal_type = input_data.get("animal_type", "poultry")

        # ==================== SENSOR DATA ANALYSIS ====================
        sensor_data = input_data.get("sensor_data", [])

        # Calculate average and detect abnormal changes
        temperatures = [s["temperature"] for s in sensor_data if "temperature" in s]
        humidities = [s["humidity"] for s in sensor_data if "humidity" in s]
        water_levels = [s["water_level"] for s in sensor_data if "water_level" in s]

        avg_temperature = mean(temperatures) if temperatures else None
        avg_humidity = round(mean(humidities), 1) if humidities else None

        # Check for temperature anomalies
        temp_increasing = False
        temp_high_alert = False
        if len(temperatures) >= 2:
            temp_increasing = temperatures[-1] > temperatures[0]
            # Optimal shed temp: poultry 18-24°C, pig 18-22°C
            optimal_max = 24 if animal_type == "poultry" else 22
            if avg_temperature and avg_temperature > optimal_max:
                temp_high_alert = True

        # Detect water level drop (compare first vs last readings)
        water_drop_percent = None
        if len(water_levels) >= 2:
            initial_water = mean(water_levels[:2])  # First day average
            recent_water = mean(water_levels[-2:])  # Last day average
            if initial_water > 0:
                water_drop_percent = ((initial_water - recent_water) / initial_water) * 100

        # ==================== MORTALITY ANALYSIS ====================
        mortality_logs = input_data.get("mortality", [])

        mortality_percents = [m["mortality_percent"] for m in mortality_logs if "mortality_percent" in m]
        mortality_counts = [m["count"] for m in mortality_logs if "count" in m]

        total_mortality = round(sum(mortality_percents), 2) if mortality_percents else 0

        # Detect mortality trend (increasing, decreasing, stable)
        mortality_increasing = False
        mortality_sudden = False
        mortality_escalation = False  # NEW: Detect rapid escalation (AI signature)

        if len(mortality_percents) >= 2:
            # Check if consistently increasing
            increasing_count = 0
            for i in range(1, len(mortality_percents)):
                if mortality_percents[i] > mortality_percents[i-1]:
                    increasing_count += 1
                # Check for sudden spike (>50% increase or jump from 0)
                if mortality_percents[i-1] == 0 and mortality_percents[i] > 0:
                    mortality_sudden = True
                elif mortality_percents[i-1] > 0 and mortality_percents[i] > mortality_percents[i-1] * 1.5:
                    mortality_sudden = True

            # Detect escalation: each day higher than previous AND reaching 50%+
            if len(mortality_percents) >= 3:
                if (mortality_percents[1] > mortality_percents[0] and
                    mortality_percents[2] > mortality_percents[1] and
                    mortality_percents[2] >= 50):
                    mortality_escalation = True

            mortality_increasing = increasing_count >= len(mortality_percents) - 1

        # ==================== MORBIDITY ANALYSIS ====================
        morbidity_logs = input_data.get("morbidity", [])

        # Collect all observations from 3 days
        raw_observations = []
        for log in morbidity_logs:
            obs_list = log.get("observations", log.get("morbidity_reported", []))
            if obs_list:
                raw_observations.extend(obs_list)

        # Add microphone audio patterns to morbidity
        microphone_logs = input_data.get("microphone_audio", [])
        if microphone_logs:
            for audio in microphone_logs:
                pattern = audio.get("audio_pattern", "")
                if pattern == "noisy_coughing":
                    raw_observations.append("respiratory distress")
                    raw_observations.append("coughing")

        # Normalize observations using LLM
        normalized_observations = self.symptom_normalizer.normalize_observations(
            raw_observations,
            animal_type,
            api_key,
            warnings
        )

        # ==================== EGG PRODUCTION ANALYSIS ====================
        egg_logs = input_data.get("egg_production", [])

        egg_defects = any(e.get("defect_noticed") in (True, "yes") for e in egg_logs)

        # Convert egg count status to percentage
        egg_production_percent = None
        if egg_logs and animal_type == "poultry":
            for log in egg_logs:
                status = log.get("count_status", "")

            latest_egg = egg_logs[-1]
            count_status = latest_egg.get("count_status", "")
            if count_status == "high":
                egg_production_percent = 85
            elif count_status == "medium":
                egg_production_percent = 60
            elif count_status == "low":
                egg_production_percent = 30

        # ==================== CCTV ANALYSIS ====================
        cctv_logs = input_data.get("cctv_activity", [])

        huddling_detected = any(c.get("activity_detected") == "huddling" for c in cctv_logs)
        huddling_days = sum(1 for c in cctv_logs if c.get("activity_detected") == "huddling")

        if cctv_logs:
            for log in cctv_logs:
                activity = log.get("activity_detected", "normal")
                icon = "⚠️ " if activity == "huddling" else "✅"

        features = {
            # Sensor data
            "shed_temperature": avg_temperature,
            "shed_humidity": avg_humidity,
            "water_flow_change": water_drop_percent,
            "temp_high_alert": temp_high_alert,
            "temp_increasing": temp_increasing,

            # Mortality
            "mortality_percent": total_mortality,
            "mortality_sudden": mortality_sudden,
            "mortality_increasing": mortality_increasing,
            "mortality_escalation": mortality_escalation,  # NEW: Rapid escalation for AI

            # Morbidity (normalized)
            "morbidity_observations": normalized_observations,

            # Egg production (poultry only)
            "egg_production_percent": egg_production_percent,
            "egg_defects": egg_defects,

            # CCTV
            "huddling_detected": huddling_detected,
            "huddling_days": huddling_days,

            # Activity patterns (can be extracted from CCTV or audio)
            "activity_pattern": None,  # Not in new schema
            "activity_score": None,  # Not in new schema
            "respiratory_sounds_level": None,  # Handled via microphone → morbidity
            "audio_pattern": None,  # Handled via microphone → morbidity
            "feed_intake_percent": None,  # Not in new schema
            "piglet_age_affected": None  # Not in new schema
        }

        return features

    def _score_disease(self, disease_id, disease_data, features):
        """
        Score a single disease based on weighted rule matching

        Returns:
            tuple: (normalized_score, explanation_list)
        """
        rules = disease_data["rules"]
        max_score = disease_data["max_score"]

        total_score = 0
        triggered_indicators = []

        for rule_name, rule_config in rules.items():
            matched, points, explanation = self._evaluate_rule(rule_name, rule_config, features)

            if matched:
                total_score += points
                triggered_indicators.append({
                    "indicator": rule_name,
                    "weight": rule_config.get("weight", 0),
                    "description": explanation
                })

        # Normalize score to 0-1 range
        normalized_score = min(total_score / max_score, 1.0)

        return normalized_score, triggered_indicators

    def _evaluate_rule(self, rule_name, rule_config, features):
        """
        Evaluate a single rule against features

        Returns:
            tuple: (matched: bool, points: float, explanation: str)
        """
        weight = rule_config.get("weight", 0)

        # Rule: Water flow drop
        if "water_flow_drop" in rule_name:
            threshold = rule_config.get("threshold", 0)
            water_change = features.get("water_flow_change")
            if water_change is not None and water_change >= threshold:
                return True, weight, f"Water consumption dropped by {water_change:.0f}% (critical threshold: {threshold}%)"

        # Rule: Mortality checks
        if "mortality" in rule_name:
            mortality = features.get("mortality_percent")
            if mortality is not None:
                threshold = rule_config.get("threshold", 0)
                operator = rule_config.get("operator", ">=")

                if self._compare(mortality, threshold, operator):
                    if "escalation" in rule_name and features.get("mortality_escalation"):
                        return True, weight, f"Rapid escalation pattern: 2-3% → 15% → 60%+ (AI signature)"
                    elif "sudden" in rule_name and features.get("mortality_sudden"):
                        return True, weight, f"Sudden mortality spike: {mortality}% of flock"
                    elif "extreme" in rule_name:
                        return True, weight, f"EXTREME MORTALITY: {mortality}% (pathognomonic for AI)"
                    elif "very_high" in rule_name:
                        return True, weight, f"Extremely high mortality: {mortality}% (ASF-like pattern)"
                    elif "high" in rule_name:
                        return True, weight, f"High mortality rate: {mortality}%"
                    elif "medium" in rule_name:
                        return True, weight, f"Medium mortality: {mortality}%"
                    elif "low" in rule_name:
                        return True, weight, f"Low chronic mortality: {mortality}%"

        # Rule: Morbidity observations (keyword matching)
        if "morbidity" in rule_name:
            keywords = rule_config.get("keywords", [])
            observations = features.get("morbidity_observations", [])

            for obs in observations:
                obs_lower = obs.lower().strip()
                for keyword in keywords:
                    keyword_lower = keyword.lower().strip()
                    # Use exact word matching, not substring
                    if self._exact_keyword_match(keyword_lower, obs_lower):
                        return True, weight, f"Clinical sign detected: '{obs}'"

        # Rule: Respiratory sounds
        if "respiratory_sounds" in rule_name:
            level = features.get("respiratory_sounds_level")
            required_level = rule_config.get("level")

            if level and required_level:
                if level.lower() == required_level.lower():
                    return True, weight, f"Respiratory distress: {level} intensity"
                elif required_level == "high" and level.lower() in ["high", "severe"]:
                    return True, weight, f"Respiratory distress: {level} intensity"

        # Rule: Activity level
        if "activity_level" in rule_name or "activity_score" in rule_name:
            activity = features.get("activity_score")
            if activity is not None:
                threshold = rule_config.get("threshold", 50)
                operator = rule_config.get("operator", "<=")

                if self._compare(activity, threshold, operator):
                    return True, weight, f"Abnormal activity level: {activity}/100 (threshold: {threshold})"

        # Rule: Activity pattern (erratic)
        if "activity_erratic" in rule_name:
            pattern = features.get("activity_pattern")
            if pattern and "erratic" in pattern.lower():
                return True, weight, "Erratic movement pattern detected (nervous signs)"

        # Rule: Feed intake
        if "feed_intake" in rule_name:
            feed = features.get("feed_intake_percent")
            if feed is not None:
                threshold = rule_config.get("threshold", 50)
                operator = rule_config.get("operator", "<=")

                if self._compare(feed, threshold, operator):
                    if "zero" in rule_name:
                        return True, weight, f"Complete feed refusal: {feed}%"
                    elif "gradual" in rule_name:
                        return True, weight, f"Gradual feed intake decline: {feed}%"
                    else:
                        return True, weight, f"Reduced feed intake: {feed}% consumed"

        # Rule: Humidity
        if "humidity_high" in rule_name:
            humidity = features.get("shed_humidity")
            if humidity is not None:
                threshold = rule_config.get("threshold", 70)
                if humidity >= threshold:
                    return True, weight, f"High humidity: {humidity}% (promotes disease)"

        # Rule: Egg production
        if "egg_production_drop" in rule_name:
            egg_prod = features.get("egg_production_percent")
            if egg_prod is not None:
                threshold = rule_config.get("threshold", 50)
                if egg_prod <= threshold:
                    return True, weight, f"Egg production dropped to {egg_prod}%"

        # Rule: Egg defects
        if "egg_defects" in rule_name:
            defects = features.get("egg_defects")
            if defects:
                return True, weight, "Egg defects detected (soft shells/deformities)"

        # Rule: Huddling
        if "huddling_detected" in rule_name:
            huddling = features.get("huddling_detected")
            if huddling:
                return True, weight, "Abnormal huddling behavior observed"

        # Rule: Audio special patterns
        if "audio_smacking" in rule_name:
            audio = features.get("audio_pattern")
            if audio and "smacking" in audio.lower():
                return True, weight, "Lip smacking sounds detected (FMD indicator)"

        if "audio_thumping" in rule_name:
            audio = features.get("audio_pattern")
            if audio and "thumping" in audio.lower():
                return True, weight, "Thumping respiratory pattern detected (PRRS indicator)"

        # Rule: Piglet mortality
        if "mortality_piglets" in rule_name:
            age = features.get("piglet_age_affected")
            mortality = features.get("mortality_percent")
            if age == "young" and mortality is not None:
                threshold = rule_config.get("threshold", 0.5)
                if mortality >= threshold:
                    return True, weight, f"High piglet mortality: {mortality}%"

        # Rule: Mortality increasing (NEW)
        if "mortality_increasing" in rule_name:
            if features.get("mortality_increasing"):
                mortality = features.get("mortality_percent", 0)
                return True, weight, f"Progressive mortality increase (total: {mortality}%)"

        # Rule: Temperature high alert (NEW)
        if "temp_high_alert" in rule_name:
            if features.get("temp_high_alert"):
                temp = features.get("shed_temperature", 0)
                return True, weight, f"Abnormally high shed temperature: {temp:.1f}°C"

        # Rule: Eye symptoms (NEW)
        if "morbidity_eye" in rule_name:
            keywords = rule_config.get("keywords", [])
            observations = features.get("morbidity_observations", [])

            for obs in observations:
                obs_lower = obs.lower().strip()
                for keyword in keywords:
                    keyword_lower = keyword.lower().strip()
                    if self._exact_keyword_match(keyword_lower, obs_lower):
                        return True, weight, f"Eye symptom detected: '{obs}'"

        return False, 0, ""

    def _exact_keyword_match(self, keyword, observation):
        """
        Check if keyword exactly matches in observation using word boundaries

        Args:
            keyword: The keyword to search for (lowercase)
            observation: The observation text (lowercase)

        Returns:
            bool: True if keyword matches as complete word(s)
        """
        import re
        # Create word boundary pattern
        pattern = r'\b' + re.escape(keyword) + r'\b'
        return bool(re.search(pattern, observation))

    def _compare(self, value, threshold, operator):
        """Helper function for numeric comparisons"""
        if operator == ">=":
            return value >= threshold
        elif operator == "<=":
            return value <= threshold
        elif operator == ">":
            return value > threshold
        elif operator == "<":
            return value < threshold
        elif operator == "==":
            return value == threshold
        return False

    def _determine_risk_level(self, confidence):
        """Determine risk level based on top disease confidence"""
        if confidence >= 70:
            return "CRITICAL"
        elif confidence >= 50:
            return "HIGH"
        elif confidence >= 30:
            return "MODERATE"
        elif confidence >= 15:
            return "LOW"
        else:
            return "HEALTHY"  # Changed from "MINIMAL"

    def _generate_recovery_plan(self, disease_name, confidence, animal_type, triggered_indicators, api_key, warnings):
        """Generate detailed recovery plan using Gemini LLM"""

        if not api_key:
            return {
                "immediate_actions": [
                    "Isolate affected animals immediately",
                    "Contact veterinarian for professional diagnosis",
                    "Improve biosecurity measures"
                ],
                "containment_steps": [
                    "Restrict movement of animals and personnel",
                    "Disinfect equipment and facilities",
                    "Monitor remaining animals closely"
                ],
                "recovery_timeline": "Consult with veterinarian for disease-specific recovery plan",
                "prevention": "Maintain vaccination schedule and biosecurity protocols"
            }

        # Build prompt for Gemini
        symptoms_list = "\n".join([f"- {ind['description']}" for ind in triggered_indicators[:5]])

        prompt = f"""You are a veterinary expert specializing in {animal_type} diseases.

DIAGNOSED DISEASE: {disease_name}
CONFIDENCE: {confidence}%
ANIMAL TYPE: {animal_type}

KEY SYMPTOMS DETECTED:
{symptoms_list}

Generate a comprehensive, actionable recovery and containment plan with these sections:

1. IMMEDIATE ACTIONS (next 24 hours):
   - List 4-5 urgent steps that must be taken immediately
   - Be specific and practical for farm conditions

2. CONTAINMENT STEPS (next 3-7 days):
   - How to prevent spread to other animals
   - Biosecurity measures
   - Quarantine protocols

3. TREATMENT PROTOCOL:
   - Specific veterinary treatments if available
   - Supportive care measures
   - Monitoring parameters

4. RECOVERY TIMELINE:
   - Expected duration for recovery/containment
   - When to expect improvement
   - Critical decision points

5. PREVENTION FOR FUTURE:
   - Vaccination recommendations
   - Management practices to prevent recurrence
   - Early warning signs to watch for

Format as clear, numbered points. Be practical and specific to farm settings in India.
Make it actionable for farmers with limited resources."""

        try:

            response = gemini_client(api_key).models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt
            )

            recovery_plan_text = response.text

            return {
                "recovery_plan": recovery_plan_text,
                "generated_by": "Gemini AI",
                "confidence_level": confidence
            }

        except Exception as error:
            warnings.append(f"Gemini could not write the recovery plan ({provider_message(error)}).")
            return {
                "immediate_actions": [
                    "Isolate affected animals immediately",
                    "Contact veterinarian for urgent consultation",
                    "Monitor for worsening of symptoms",
                    "Improve biosecurity measures",
                    "Document all symptoms daily"
                ],
                "containment_steps": [
                    "Restrict all movement in/out of farm",
                    "Disinfect equipment, footwear, and vehicles",
                    "Monitor remaining animals twice daily",
                    "Keep detailed records of all animals"
                ],
                "recovery_timeline": "Consult veterinarian immediately for disease-specific timeline",
                "prevention": "Work with veterinarian to establish prevention protocol"
            }

    def _summarize_inputs(self, features):
        """Create a summary of key input parameters from 3-day data"""
        summary = {}

        if features.get("shed_temperature") is not None:
            summary["avg_shed_temperature"] = f"{round(features['shed_temperature'], 1)}°C"
        if features.get("shed_humidity") is not None:
            summary["avg_shed_humidity"] = f"{round(features['shed_humidity'], 1)}%"
        if features.get("water_flow_change") is not None:
            summary["water_level_change"] = f"{round(features['water_flow_change'], 1)}%"
        if features.get("mortality_percent") is not None:
            summary["total_mortality_3days"] = f"{features['mortality_percent']}%"
        if features.get("mortality_sudden"):
            summary["sudden_mortality_spike"] = "Yes"
        if features.get("mortality_increasing"):
            summary["mortality_trend"] = "INCREASING"
        if features.get("egg_production_percent") is not None:
            summary["egg_production"] = f"{features['egg_production_percent']}%"
        if features.get("egg_defects"):
            summary["egg_defects_detected"] = "Yes"
        if features.get("huddling_detected"):
            summary["huddling_behavior"] = "Detected"
        if features.get("temp_high_alert"):
            summary["temperature_alert"] = "ABNORMALLY HIGH"

        symptom_count = len(features.get("morbidity_observations", []))
        if symptom_count > 0:
            summary["clinical_signs_detected"] = symptom_count

        return summary