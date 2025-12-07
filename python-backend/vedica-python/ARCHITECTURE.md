# PRISM-Vet Architecture Documentation

Into the system, normal because first we get the input
Then we basically
## Detailed Flow

### 1. API Layer (`app.py`)

**Endpoint**: `POST /analyze`

**Function**: Entry point for disease analysis

```python
@app.route('/analyze', methods=['POST'])
def analyze():
    # 1. Validate JSON input
    # 2. Check required fields (animal_type)
    # 3. Pass to disease engine
    # 4. Format response
    # 5. Return JSON
```

**What it does:**
- Receives 3-day farm logs as JSON
- Validates input structure
- Calls `PRISMVetEngine.analyze()`
- Formats results for API response

---

### 2. Disease Engine (`disease_engine.py`)

#### Main Class: `PRISMVetEngine`

##### 2.1 Initialization
```python
def __init__(self):
    # Load disease rules database
    self.disease_rules = DISEASE_RULES
    
    # Load reference ranges (optimal temp/humidity)
    self.reference_ranges = REFERENCE_RANGES
    
    # Initialize symptom normalizer (with Gemini)
    self.symptom_normalizer = get_normalizer()
    
    # Initialize Gemini for recovery plans
    self.gemini_client = genai.Client(api_key)
```

##### 2.2 Analysis Pipeline
```python
def analyze(input_data):
    # STEP 1: Check for vet-confirmed diseases (100% confidence)
    # STEP 2: Extract features from 3-day data
    # STEP 3: Score each disease against extracted features
    # STEP 4: Rank diseases by confidence
    # STEP 5: Determine risk level
    # STEP 6: Generate recovery plan (if not healthy)
    # STEP 7: Return results
```

**Detailed Steps:**

##### STEP 1: Vet-Confirmed Diseases
```
Check disease_report array
  ├─ If present → 100% confidence
  └─ Add to confirmed_diseases list
```

##### STEP 2: Feature Extraction (`_extract_features()`)
```
INPUT: 3-day farm logs
  │
  ├─ SENSOR DATA ANALYSIS
  │   ├─ Calculate avg temperature
  │   ├─ Calculate avg humidity
  │   ├─ Detect water level drop (first day vs last day)
  │   ├─ Check temperature anomaly (> optimal range)
  │   └─ Detect temperature trend (increasing/stable)
  │
  ├─ MORTALITY ANALYSIS
  │   ├─ Sum total mortality over 3 days
  │   ├─ Detect sudden spikes (>50% increase day-to-day)
  │   ├─ Detect increasing trend (0→1→3)
  │   └─ Print daily breakdown
  │
  ├─ MORBIDITY ANALYSIS
  │   ├─ Collect raw observations from all 3 days
  │   ├─ Add microphone audio → morbidity mapping
  │   │   (noisy_coughing → "respiratory distress", "coughing")
  │   ├─ Send to Symptom Normalizer (LLM)
  │   │   Raw: ["kampan ho raha hai", "wobbly walk"]
  │   │   ↓
  │   │   Normalized: ["tremors", "wobbly"]
  │   └─ Return standardized keywords
  │
  ├─ EGG PRODUCTION ANALYSIS (poultry only)
  │   ├─ Convert status to %: low=30%, medium=60%, high=85%
  │   └─ Check for defects
  │
  └─ CCTV ANALYSIS
      ├─ Count huddling days
      └─ Flag if huddling detected
```

**Output Features Dict:**
```python
{
    # Sensor
    "shed_temperature": 40.8,
    "shed_humidity": 60.0,
    "water_flow_change": 24.4,  # % drop
    "temp_high_alert": True,     # > 22°C for pigs
    "temp_increasing": True,
    
    # Mortality
    "mortality_percent": 4.0,    # 0+1+3
    "mortality_sudden": True,    # 0→1 is spike
    "mortality_increasing": True, # 0→1→3 trend
    
    # Symptoms
    "morbidity_observations": [
        "tremors",
        "wobbly",
        "constipation",
        "eye discharge",
        "purple ears",
        "diarrhea",
        "ataxia"
    ],
    
    # CCTV
    "huddling_detected": True,
    "huddling_days": 3
}
```

##### STEP 3: Disease Scoring (`_score_disease()`)
```
For each disease (e.g., Classical Swine Fever):
  │
  ├─ Get disease rules from disease_rules.py
  │
  ├─ For each rule:
  │   ├─ Evaluate if rule matches features
  │   │   Example: "morbidity_nervous"
  │   │   ├─ Keywords: ["tremors", "wobbly", "ataxia"]
  │   │   ├─ Check if any keyword in morbidity_observations
  │   │   └─ If match: add rule weight to score
  │   │
  │   └─ Collect triggered indicators
  │
  ├─ Calculate total score
  │
  └─ Normalize: confidence = (score / max_score) × 100%
```

**Example Rule Evaluation:**

```python
# Classical Swine Fever
"morbidity_nervous": {
    "keywords": ["tremors", "wobbly", "ataxia"],
    "weight": 5.0
}

# Check:
observations = ["tremors", "wobbly", "constipation", "purple ears"]
for obs in observations:
    for keyword in ["tremors", "wobbly", "ataxia"]:
        if keyword in obs:
            score += 5.0  # Match!
            explanation = "Clinical sign detected: 'tremors'"
```

**All Rules Evaluated:**
- Water flow drop
- Mortality rates (increasing, high, very_high)
- Temperature anomalies (NEW)
- Clinical symptoms (keyword matching)
- Respiratory sounds
- Activity levels
- Feed/water intake
- Egg production
- Huddling behavior
- Audio patterns

##### STEP 4: Ranking
```
disease_scores = {
    "classical_swine_fever": 68.5%,
    "african_swine_fever": 42.3%,
    "prrs": 18.7%,
    "foot_and_mouth_disease": 12.1%
}

Sort by confidence (descending)
  ↓
ranked_diseases = [
    1. Classical Swine Fever: 68.5%
    2. African Swine Fever: 42.3%
    3. PRRS: 18.7%
]
```

##### STEP 5: Risk Level Determination
```python
def _determine_risk_level(confidence):
    if confidence >= 70: return "CRITICAL"
    if confidence >= 50: return "HIGH"
    if confidence >= 30: return "MODERATE"
    if confidence >= 15: return "LOW"
    return "HEALTHY"
```

##### STEP 6: Recovery Plan Generation (NEW)
```
If top_confidence >= 15% (not healthy):
  │
  ├─ Build Gemini prompt with:
  │   ├─ Disease name
  │   ├─ Confidence %
  │   ├─ Animal type
  │   └─ Top 5 symptoms
  │
  ├─ Call Gemini AI API
  │   Model: gemini-2.0-flash-exp
  │
  ├─ Generate detailed plan:
  │   ├─ Immediate Actions (24h)
  │   ├─ Containment Steps (3-7 days)
  │   ├─ Treatment Protocol
  │   ├─ Recovery Timeline
  │   └─ Prevention Measures
  │
  └─ Add to response
```

##### STEP 7: Return Results
```json
{
  "status": "success",
  "timestamp": "2025-12-20T...",
  "animal_type": "pig",
  "risk_level": "HIGH",
  "primary_suspect": [
    "classical_swine_fever",
    {
      "name": "Classical Swine Fever (CSF)",
      "confidence": 68.5,
      "triggered_indicators": [...]
    }
  ],
  "differential_diagnosis": [...],
  "recovery_plan": {
    "recovery_plan": "...(Gemini-generated text)...",
    "generated_by": "Gemini AI",
    "confidence_level": 68.5
  },
  "input_summary": {...}
}
```

---

### 3. Symptom Normalizer (`symptom_normalizer.py`)

**Purpose**: Convert multilingual/colloquial observations to standardized medical keywords

#### Flow:
```
Raw Observations:
["kampan ho raha hai", "gummed up eyes", "drunk walk"]
  │
  ├─ Try LLM Normalization (Gemini)
  │   ├─ Build prompt with standard keywords
  │   ├─ Call gemini-2.0-flash-exp
  │   └─ Parse JSON response
  │
  ├─ If LLM fails → Fallback to keyword matching
  │   ├─ Check against 100+ mappings
  │   └─ Hindi/English/colloquial support
  │
  └─ Return normalized keywords
      ["tremors", "eye discharge", "wobbly"]
```

**LLM Prompt Structure:**
```
You are a veterinary expert for [animal_type].

Convert these observations to STANDARD KEYWORDS:
["kampan ho raha hai", "drunk walk"]

STANDARD KEYWORDS:
- tremors, shaking, convulsions
- wobbly, uncoordinated, ataxia
...

Return ONLY JSON array: ["tremors", "wobbly"]
```

**Fallback Mappings:**
```python
{
    "tremors": ["kampan", "kampkampi", "shaking", "shivering"],
    "wobbly": ["drunk walk", "ladkhadana", "uncoordinated"],
    "eye discharge": ["gummed up eyes", "sticky discharge"],
    ...
}
```

---

### 4. Disease Rules (`disease_rules.py`)

**Structure**:
```python
DISEASE_RULES = {
    "classical_swine_fever": {
        "name": "Classical Swine Fever (CSF)",
        "animal_type": "pig",
        "rules": {
            "morbidity_nervous": {
                "keywords": ["tremors", "wobbly", "ataxia"],
                "weight": 5.0
            },
            "temp_high_alert": {
                "detected": True,
                "weight": 3.0
            },
            "mortality_increasing": {
                "detected": True,
                "weight": 2.5
            },
            ...
        },
        "max_score": 33.5
    }
}
```

**8 Diseases Defined:**
1. Avian Influenza (poultry)
2. Newcastle Disease (poultry)
3. Chronic Respiratory Disease (poultry)
4. Coccidiosis (poultry)
5. African Swine Fever (pig)
6. Classical Swine Fever (pig)
7. Foot and Mouth Disease (pig)
8. PRRS / Blue Ear Disease (pig)

**Rule Types:**
- **Sensor-based**: Water drop, temperature, humidity
- **Mortality-based**: High, very_high, increasing, sudden
- **Symptom-based**: Keyword matching in observations
- **Behavioral**: Huddling, activity patterns
- **Production**: Egg drops, defects

**Weighting Philosophy:**
- 5.0 = Pathognomonic (hallmark) symptoms
- 3.0-4.0 = Critical indicators
- 2.0-2.5 = High indicators
- 1.0-1.5 = Moderate/supporting evidence

---

## Data Flow Example

**Input**: User's pig farm with CSF symptoms

```
1. Flask receives JSON:
   {
     "animal_type": "pig",
     "sensor_data": [39.5°C, 40.5°C, 41°C...],
     "mortality": [0%, 1%, 3%],
     "morbidity": ["kampan", "wobbly", "purple ears"]
   }

2. Disease Engine extracts features:
   ✓ Temperature: 40.8°C (ALERT! > 22°C)
   ✓ Mortality: 4% total, INCREASING trend
   ✓ Symptoms: tremors, wobbly, purple ears (normalized)
   ✓ Huddling: Yes (3 days)

3. Score CSF:
   Rule: morbidity_nervous → Match "tremors", "wobbly"
     Score: +5.0 (weight)
   Rule: temp_high_alert → Match (40.8°C > 22°C)
     Score: +3.0
   Rule: mortality_increasing → Match (0→1→3)
     Score: +2.5
   Rule: morbidity_skin → Match "purple ears"
     Score: +3.0
   Rule: huddling_detected → Match
     Score: +1.5
   
   Total: 15.0 / 33.5 max = 44.8%

4. Score ASF:
   Rule: mortality_very_high → Match (4% >= 2%)
     Score: +5.0
   Rule: morbidity_skin → Match "purple ears"
     Score: +4.5
   Rule: huddling_detected → Match
     Score: +2.0
   
   Total: 11.5 / 31.5 max = 36.5%

5. CSF wins! (44.8% > 36.5%)

6. Generate recovery plan via Gemini

7. Return diagnosis: CSF at 44.8% confidence
```

---

## Key Improvements in v2.0

### 1. Enhanced Logging
- Every step prints detailed analysis
- Shows sensor readings, mortality breakdown
- Displays normalized symptoms
- Logs each disease score

### 2. Better Accuracy
- Temperature anomaly detection
- Mortality trend analysis (increasing/sudden)
- Stronger nervous sign weighting for CSF
- Eye symptom detection
- Progressive mortality flag

### 3. Recovery Recommendations
- Gemini AI-powered action plans
- Immediate actions (24h)
- Containment steps (3-7 days)
- Treatment protocols
- Recovery timelines
- Prevention measures

### 4. Multilingual Support
- Hindi keywords expanded
- Colloquial terms ("kampan", "drunk walk")
- LLM handles any language
- Fallback for offline mode

---

## File Responsibilities

| File | Purpose | Key Functions |
|------|---------|---------------|
| `app.py` | API server | `/analyze`, input validation |
| `disease_engine.py` | Core analysis | `analyze()`, `_extract_features()`, `_score_disease()` |
| `disease_rules.py` | Knowledge base | Disease definitions, rules, weights |
| `symptom_normalizer.py` | Symptom translation | `normalize_observations()`, LLM + fallback |
| `test_engine.py` | Testing | Run test cases, accuracy validation |
| `test_samples.json` | Test data | 13 test cases covering all diseases |

---

## Performance

- **Feature Extraction**: ~100ms
- **Symptom Normalization**: ~2-3s (LLM) or ~10ms (fallback)
- **Disease Scoring**: ~50ms (8 diseases)
- **Recovery Plan**: ~3-5s (Gemini)
- **Total**: ~5-8s with AI, ~200ms without AI

---

## Accuracy Factors

**High Accuracy When**:
- All 3 days of data provided
- Multiple data sources (sensors + symptoms + CCTV)
- Specific symptom descriptions
- Clear hallmark symptoms present

**Lower Accuracy When**:
- Single day data only
- Only one data source
- Vague symptoms ("sick", "not well")
- Mixed symptoms from multiple diseases

---

## Future Enhancements

1. **Time-series ML**: Predict disease 24h before symptoms
2. **Image Analysis**: Add lesion/feces image recognition
3. **Weather Integration**: Include weather data (seasonal diseases)
4. **Herd History**: Track vaccination/previous disease history
5. **Regional Patterns**: Learn from farm clusters

---

**Version**: 2.0.0  
**Last Updated**: December 2025  
**Status**: Production-ready

