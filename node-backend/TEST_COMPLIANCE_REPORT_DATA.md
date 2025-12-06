# Test Bodies to Create Missing Compliance Report Data

**Endpoint:** `POST /activity/create`

**Headers:**
```
Authorization: Bearer <YOUR_JWT_TOKEN>
Content-Type: application/json
```

---

## Create Morbidity Entries

### Morbidity 1 - 2025-11-05
```json
{
  "activity_type": "morbidity",
  "activity_json": {
    "date": "2025-11-05",
    "morbidity_reported": [
      "lethargy",
      "loss of appetite",
      "ruffled feathers"
    ]
  }
}
```

### Morbidity 2 - 2025-11-15
```json
{
  "activity_type": "morbidity",
  "activity_json": {
    "date": "2025-11-15",
    "morbidity_reported": [
      "blue ears",
      "cyanosis of ears",
      "respiratory distress"
    ]
  }
}
```

### Morbidity 3 - 2025-12-02
```json
{
  "activity_type": "morbidity",
  "activity_json": {
    "date": "2025-12-02",
    "morbidity_reported": [
      "weak birds",
      "diarrhea",
      "trembling"
    ]
  }
}
```

---

## Create Egg Production Entries

### Egg Production 1 - 2025-11-10
```json
{
  "activity_type": "egg_production",
  "activity_json": {
    "date": "2025-11-10",
    "count_status": "high",
    "defect_noticed": false
  }
}
```

### Egg Production 2 - 2025-11-20
```json
{
  "activity_type": "egg_production",
  "activity_json": {
    "date": "2025-11-20",
    "count_status": "medium",
    "defect_noticed": true
  }
}
```

### Egg Production 3 - 2025-12-01
```json
{
  "activity_type": "egg_production",
  "activity_json": {
    "date": "2025-12-01",
    "count_status": "low",
    "defect_noticed": false
  }
}
```

### Egg Production 4 - 2025-12-05
```json
{
  "activity_type": "egg_production",
  "activity_json": {
    "date": "2025-12-05",
    "count_status": "high",
    "defect_noticed": false
  }
}
```

---

## After Creating These, Test Compliance Report Again

```json
{
  "start_date": "2025-11-02",
  "end_date": "2025-12-06"
}
```

**Expected Result:**
- `morbidity` array should have 3 entries (one for each date)
- `egg_production` array should have 4 entries (one for each date)
- Each morbidity entry will have all observations combined for that date
- Each egg_production entry will show the status and defect information
