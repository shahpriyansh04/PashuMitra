# Test Bodies for Activity/Create Endpoint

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
| `activity_type` | string | ✅ Yes | One of: cleaning, feed_check, visitor_entry, footbath_change, waste_disposal, vaccination, disease_report, general_note |
| `value` | string | ✅ Yes | Natural language description of the activity. AI will parse this to extract structured data. |
| `entryDate` | string (YYYY-MM-DD) | ❌ No | Date when activity started. If not provided, uses today's date. |
| `entryTime` | string (HH:MM:SS) | ❌ No | Time when activity started. If not provided, uses current time. |
| `exitDate` | string (YYYY-MM-DD) | ❌ No | Date when activity ended (for activities with duration). |
| `exitTime` | string (HH:MM:SS) | ❌ No | Time when activity ended (for activities with duration). |
| `meta` | object | ❌ No | Additional metadata (e.g., `{"location": "farm1", "notes": "..."}`). |

---

## 1. CLEANING

**Minimal (only required):**
```json
{
  "activity_type": "cleaning",
  "value": "Cleaned the main poultry shed this morning, wiped all surfaces and swept the floors thoroughly"
}
```

**With optional date/time override:**
```json
{
  "activity_type": "cleaning",
  "value": "Cleaned the main poultry shed this morning, wiped all surfaces and swept the floors thoroughly",
  "entryDate": "2025-12-05",
  "entryTime": "09:30:00"
}
```

**Expected activity_json:**
```json
{
  "area": "shed1",
  "date": "2025-12-05",
  "time": "09:00:00"
}
```

---

## 2. FEED_CHECK

```json
{
  "activity_type": "feed_check",
  "value": "Checked feed in poultry shed 1. Given 75% feed, birds consumed 85% of it. Very good appetite today."
}
```

**Expected activity_json:**
```json
{
  "location": "poultry_shed_1",
  "feed_given_percent": 75,
  "feed_consumed_percent": 85,
  "date": "2025-12-05",
  "time": "10:30:00"
}
```

---

## 3. VISITOR_ENTRY

```json
{
  "activity_type": "visitor_entry",
  "value": "Dr. Sharma the veterinarian visited at 2 PM today for routine checkup. Vehicle disinfected. Used PPE and footbath before entering. Vehicle number is MH-01-AB-1234. Left at 3:30 PM."
}
```

**Expected activity_json:**
```json
{
  "visitor_name": "Dr. Sharma",
  "purpose": "vet_check",
  "vehicle_disinfected": "yes",
  "ppe_used": "yes",
  "footbath_used": "yes",
  "vehicle_number": "MH-01-AB-1234",
  "entry_date": "2025-12-05",
  "entry_time": "14:00:00",
  "exit_date": "2025-12-05",
  "exit_time": "15:30:00"
}
```

---

## 4. FOOTBATH_CHANGE

```json
{
  "activity_type": "footbath_change",
  "value": "Changed the disinfectant at main gate footbath this morning. Used Virkon solution. Everything looks good for biosecurity."
}
```

**Expected activity_json:**
```json
{
  "location": "main_gate",
  "disinfectant_used": "Virkon",
  "status": "changed",
  "date": "2025-12-05",
  "time": "08:00:00"
}
```

---

## 5. WASTE_DISPOSAL

```json
{
  "activity_type": "waste_disposal",
  "value": "Disposed of poultry litter from shed 1. Sent to vendor for composting. Around 200kg collected today."
}
```

**Expected activity_json:**
```json
{
  "waste_type": "litter",
  "location": "poultry_shed_1",
  "disposal_method": "vendor_pickup",
  "date": "2025-12-05",
  "time": "11:00:00"
}
```

---

## 6. VACCINATION

```json
{
  "activity_type": "vaccination",
  "value": "Vaccinated 150 young birds in pig pen 1 today against swine fever. All birds handled smoothly. Started at 11 AM finished by 12:30 PM"
}
```

**Expected activity_json:**
```json
{
  "vaccination_name": "Swine_Fever",
  "location": "pig_pen_1",
  "age_group": "young",
  "date": "2025-12-05",
  "time": "11:00:00"
}
```

---

## 7. DISEASE_REPORT

```json
{
  "activity_type": "disease_report",
  "value": "Found 2 birds showing respiratory symptoms in poultry shed 2. Lethargy, coughing, nasal discharge observed. 1 bird died suddenly today. Others seem normal."
}
```

**Expected activity_json:**
```json
{
  "location": "poultry_shed_2",
  "morbidity": "Respiratory symptoms: lethargy, coughing, nasal discharge",
  "mortality_count": 1,
  "mortality_status": "sudden",
  "date": "2025-12-05",
  "time": "10:00:00"
}
```

---

## 8. GENERAL_NOTE

```json
{
  "activity_type": "general_note",
  "value": "Weather is very cold today in pig pen 2. Made sure all animals have proper bedding and ventilation is good. Water not freezing yet. Monitor tomorrow."
}
```

**Expected activity_json:**
```json
{
  "location": "pig_pen_2",
  "note": "Weather is very cold. Ensured proper bedding and ventilation. Water not freezing yet. Monitor tomorrow.",
  "date": "2025-12-05",
  "time": "14:00:00"
}
```

---

## Testing Curl Commands

Replace `<FARMER_ID>` with an actual farmer ID and `<JWT_TOKEN>` with your token.

### Test 1: Cleaning
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "cleaning",
    "value": "Cleaned the main poultry shed this morning, wiped all surfaces and swept the floors thoroughly"
  }'
```

### Test 2: Feed Check
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "feed_check",
    "value": "Checked feed in poultry shed 1. Given 75% feed, birds consumed 85% of it. Very good appetite today."
  }'
```

### Test 3: Visitor Entry
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "visitor_entry",
    "value": "Dr. Sharma the veterinarian visited at 2 PM today for routine checkup. Vehicle disinfected. Used PPE and footbath before entering. Vehicle number is MH-01-AB-1234. Left at 3:30 PM."
  }'
```

### Test 4: Footbath Change
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "footbath_change",
    "value": "Changed the disinfectant at main gate footbath this morning. Used Virkon solution. Everything looks good for biosecurity."
  }'
```

### Test 5: Waste Disposal
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "waste_disposal",
    "value": "Disposed of poultry litter from shed 1. Sent to vendor for composting. Around 200kg collected today."
  }'
```

### Test 6: Vaccination
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "vaccination",
    "value": "Vaccinated 150 young birds in pig pen 1 today against swine fever. All birds handled smoothly. Started at 11 AM finished by 12:30 PM"
  }'
```

### Test 7: Disease Report
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "disease_report",
    "value": "Found 2 birds showing respiratory symptoms in poultry shed 2. Lethargy, coughing, nasal discharge observed. 1 bird died suddenly today. Others seem normal."
  }'
```

### Test 8: General Note
```bash
curl -X POST http://localhost:5000/activity/create \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_type": "general_note",
    "value": "Weather is very cold today in pig pen 2. Made sure all animals have proper bedding and ventilation is good. Water not freezing yet. Monitor tomorrow."
  }'
```

---

## Validation Checklist

✅ **activity_json** should contain:
- Correct field names matching schema
- Proper enum values (from defined list)
- Correct data types (string, number, date-time)
- All available fields populated (null for missing)

✅ **description** should contain human-readable summary

✅ **impact_score** should be 0-5 (higher for health/disease concerns)

✅ **weight** should be 1-3 (importance level)

✅ **confidence** should be 0-1 (certainty of parsing)

✅ **entryDate/entryTime** should match or infer from value text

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
    "activity_type": "cleaning",
    "value": "...",
    "activity_json": {
      "area": "shed1",
      "date": "2025-12-05",
      "time": "09:00:00"
    },
    "description": "...",
    "impact_score": 2,
    "weight": 2,
    "confidence": 0.85,
    "entryDate": "2025-12-05T...",
    "entryTime": "09:00:00",
    "exitDate": null,
    "exitTime": "",
    "meta": {
      "source": "manual"
    },
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```
