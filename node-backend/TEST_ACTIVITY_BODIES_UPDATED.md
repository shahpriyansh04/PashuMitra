# Test Bodies for Updated Activity/Create Endpoint (13 Activity Types)

**Endpoint:** `POST /activity/create`

**Headers:**
```
Authorization: Bearer <YOUR_JWT_TOKEN>
Content-Type: application/json
```

---

## Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `activity_type` | string | ✅ Yes | One of the 13 types below |
| `value` | string | ✅ Yes | Natural language description. AI will parse to extract structured data. |
| `entryDate` | string (YYYY-MM-DD) | ❌ No | Date when activity started. Defaults to today. |
| `entryTime` | string (HH:MM:SS) | ❌ No | Time when activity started. Defaults to current time. |
| `exitDate` | string (YYYY-MM-DD) | ❌ No | Date when activity ended. |
| `exitTime` | string (HH:MM:SS) | ❌ No | Time when activity ended. |
| `meta` | object | ❌ No | Additional metadata. |

---

## 1. VISITOR_ENTRY

```json
{
  "activity_type": "visitor_entry",
  "value": "Dr. Sharma the veterinarian visited today at 2 PM for routine checkup. Used PPE and footbath before entering. Left at 3:30 PM."
}
```

**Expected activity_json:**
```json
{
  "visitor_name": "Dr. Sharma",
  "purpose": "routine checkup",
  "ppe_used": "yes",
  "footbath_used": "yes",
  "entry_date": "2025-12-06",
  "entry_time": "14:00:00",
  "exit_date": "2025-12-06",
  "exit_time": "15:30:00"
}
```

---

## 2. VEHICLE_ENTRY

```json
{
  "activity_type": "vehicle_entry",
  "value": "Feed supplier vehicle arrived at 10 AM. Vehicle was disinfected before entering. Left at 10:45 AM. Vehicle number: MH-02-AB-5678"
}
```

**Expected activity_json:**
```json
{
  "vehicle_number": "MH-02-AB-5678",
  "purpose": "feed supply",
  "vehicle_disinfected": "yes",
  "entry_date": "2025-12-06",
  "entry_time": "10:00:00",
  "exit_date": "2025-12-06",
  "exit_time": "10:45:00"
}
```

---

## 3. VACCINATION

```json
{
  "activity_type": "vaccination",
  "value": "Vaccinated 200 birds in poultry shed 1 against ND virus. Vaccination started at 11 AM and completed by 12 PM."
}
```

**Expected activity_json:**
```json
{
  "vaccination_name": "ND",
  "location": "poultry_shed_1",
  "date": "2025-12-06",
  "time": "11:00:00"
}
```

---

## 4. MORTALITY

```json
{
  "activity_type": "mortality",
  "value": "Found 5 dead birds in poultry shed 2 this morning. They were disposed by deep burial method. This represents about 5% of total population."
}
```

**Expected activity_json:**
```json
{
  "date": "2025-12-06",
  "count": 5,
  "disposal_method": "deep burial",
  "mortality_percent": 5
}
```

---

## 5. FOOTBATH_DISINFECTION

```json
{
  "activity_type": "footbath_disinfection",
  "value": "Changed footbath solution at poultry shed 1 entrance this morning at 8 AM. Status: changed and ready for use."
}
```

**Expected activity_json:**
```json
{
  "location": "poultry_shed_1",
  "status": "yes",
  "date": "2025-12-06",
  "time": "08:00:00"
}
```

---

## 6. SHED_DISINFECTION

```json
{
  "activity_type": "shed_disinfection",
  "value": "Disinfected pig pen 1 completely using approved disinfectant. All walls and floors sprayed. Done at 9 AM."
}
```

**Expected activity_json:**
```json
{
  "location": "pig_pen_1",
  "status": "yes",
  "date": "2025-12-06",
  "time": "09:00:00"
}
```

---

## 7. WATER_DISINFECTION

```json
{
  "activity_type": "water_disinfection",
  "value": "Added chlorine to water tank this morning at 7 AM. Proper dosage given for biosecurity."
}
```

**Expected activity_json:**
```json
{
  "date": "2025-12-06",
  "time": "07:00:00",
  "chlorine_added": "yes"
}
```

---

## 8. WASTE_DISPOSAL

```json
{
  "activity_type": "waste_disposal",
  "value": "Disposed litter from poultry shed 2. Sent to vendor for composting. Around 100kg collected at 3 PM."
}
```

**Expected activity_json:**
```json
{
  "waste_type": "litter",
  "location": "poultry_shed_2",
  "disposal_method": "vendor_pickup",
  "date": "2025-12-06",
  "time": "15:00:00"
}
```

---

## 9. DISEASE_REPORT

```json
{
  "activity_type": "disease_report",
  "value": "Detected coccidiosis in poultry shed 1 this morning. 3 birds showing symptoms. Immediate action taken."
}
```

**Expected activity_json:**
```json
{
  "location": "poultry_shed_1",
  "disease_name": "coccidiosis",
  "date": "2025-12-06",
  "time": "08:00:00"
}
```

---

## 10. MORBIDITY

```json
{
  "activity_type": "morbidity",
  "value": "Observed birds in pig pen 2 showing lethargy, loss of appetite, and ruffled feathers. Need to monitor closely."
}
```

**Expected activity_json:**
```json
{
  "morbidity_reported": [
    "lethargy",
    "loss of appetite",
    "ruffled feathers"
  ]
}
```

---

## 11. EGG_PRODUCTION

```json
{
  "activity_type": "egg_production",
  "value": "Egg production today is high. Collected 150 eggs from poultry shed 1. No defects noticed in any eggs."
}
```

**Expected activity_json:**
```json
{
  "count_status": "high",
  "defect_noticed": false
}
```

---

## 12. FEED_CHECK

```json
{
  "activity_type": "feed_check",
  "value": "Checked feed in poultry shed 1. Given 3kg feed, birds consumed about 2/3rd of it. Very good appetite."
}
```

**Expected activity_json:**
```json
{
  "location": "poultry_shed_1",
  "feed_given_percent": 60,
  "feed_consumed_percent": 67,
  "date": "2025-12-06",
  "time": "10:00:00"
}
```

---

## 13. GENERAL_NOTE

```json
{
  "activity_type": "general_note",
  "value": "Weather is very cold today in pig pen 2. Made sure all animals have proper bedding. Water not freezing yet. Monitor temperature tomorrow."
}
```

**Expected activity_json:**
```json
{
  "location": "pig_pen_2",
  "note": "Weather is very cold. Ensured proper bedding. Water not freezing yet. Monitor temperature tomorrow.",
  "date": "2025-12-06",
  "time": "14:00:00"
}
```

---

## Testing with cURL

### Test 1: Visitor Entry
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "visitor_entry",
    "value": "Dr. Sharma the veterinarian visited today at 2 PM for routine checkup. Used PPE and footbath before entering. Left at 3:30 PM."
  }'
```

### Test 2: Vehicle Entry
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "vehicle_entry",
    "value": "Feed supplier vehicle arrived at 10 AM. Vehicle was disinfected before entering. Left at 10:45 AM. Vehicle number: MH-02-AB-5678"
  }'
```

### Test 3: Vaccination
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "vaccination",
    "value": "Vaccinated 200 birds in poultry shed 1 against ND virus. Vaccination started at 11 AM and completed by 12 PM."
  }'
```

### Test 4: Mortality
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "mortality",
    "value": "Found 5 dead birds in poultry shed 2 this morning. They were disposed by deep burial method. This represents about 5% of total population."
  }'
```

### Test 5: Footbath Disinfection
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "footbath_disinfection",
    "value": "Changed footbath solution at poultry shed 1 entrance this morning at 8 AM. Status: changed and ready for use."
  }'
```

### Test 6: Shed Disinfection
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "shed_disinfection",
    "value": "Disinfected pig pen 1 completely using approved disinfectant. All walls and floors sprayed. Done at 9 AM."
  }'
```

### Test 7: Water Disinfection
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "water_disinfection",
    "value": "Added chlorine to water tank this morning at 7 AM. Proper dosage given for biosecurity."
  }'
```

### Test 8: Waste Disposal
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "waste_disposal",
    "value": "Disposed litter from poultry shed 2. Sent to vendor for composting. Around 100kg collected at 3 PM."
  }'
```

### Test 9: Disease Report
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "disease_report",
    "value": "Detected coccidiosis in poultry shed 1 this morning. 3 birds showing symptoms. Immediate action taken."
  }'
```

### Test 10: Morbidity
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "morbidity",
    "value": "Observed birds in pig pen 2 showing lethargy, loss of appetite, and ruffled feathers. Need to monitor closely."
  }'
```

### Test 11: Egg Production
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "egg_production",
    "value": "Egg production today is high. Collected 150 eggs from poultry shed 1. No defects noticed in any eggs."
  }'
```

### Test 12: Feed Check
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "feed_check",
    "value": "Checked feed in poultry shed 1. Given 3kg feed, birds consumed about 2/3rd of it. Very good appetite."
  }'
```

### Test 13: General Note
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "general_note",
    "value": "Weather is very cold today in pig pen 2. Made sure all animals have proper bedding. Water not freezing yet. Monitor temperature tomorrow."
  }'
```

---

## Response Format

Expected response after creating each activity:

```json
{
  "success": true,
  "message": "Activity logged",
  "data": {
    "_id": "...",
    "farmer_id": "...",
    "activity_type": "visitor_entry",
    "value": "...",
    "activity_json": {
      "visitor_name": "Dr. Sharma",
      "purpose": "routine checkup",
      "ppe_used": "yes",
      "footbath_used": "yes",
      "entry_date": "2025-12-06",
      "entry_time": "14:00:00",
      "exit_date": "2025-12-06",
      "exit_time": "15:30:00"
    },
    "description": "...",
    "impact_score": 2,
    "weight": 2,
    "confidence": 0.85,
    "entryDate": "2025-12-06T...",
    "entryTime": "14:00:00",
    "exitDate": null,
    "exitTime": "",
    "meta": {
      "location": "",
      "quantity": 0
    },
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

---

## Validation Checklist

✅ **activity_json** should contain:
- Correct field names matching schema
- Proper enum values (from defined list)
- Correct data types (string, number, date-time, array, boolean)
- All available fields populated (null if not determined)

✅ **description** should contain human-readable summary

✅ **impact_score** should be 0-5 (higher for critical activities)

✅ **weight** should be 1-3 (importance level)

✅ **confidence** should be 0-1 (certainty of parsing)

✅ **Date/Time** should be extracted or use defaults (Date.now())

---

## Notes

- All natural language inputs are parsed by Gemini AI
- Structured data is extracted into activity_json
- Default date/time is current date/time if not mentioned
- Feed check intelligently converts kg to percentage
- Morbidity returns array of symptoms
- Egg production returns boolean for defects
