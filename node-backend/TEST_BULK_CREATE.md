# Bulk Activity Creation API

**Endpoint:** `POST /activity/create-bulk`

**Headers:**
```
Authorization: Bearer <YOUR_JWT_TOKEN>
Content-Type: application/json
```

---

## Request Format

The request body must contain an `activities` array with multiple activity objects:

```json
{
  "activities": [
    { activity_object_1 },
    { activity_object_2 },
    { activity_object_3 },
    ...
  ]
}
```

---

## Example 1: Bulk Create with Quick Entry (Multiple Activities)

```json
{
  "activities": [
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
    },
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
    },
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
  ]
}
```

---

## Example 2: Bulk Create Egg Production Entries

```json
{
  "activities": [
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-11-10",
        "count_status": "high",
        "defect_noticed": false
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-11-20",
        "count_status": "medium",
        "defect_noticed": true
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-12-01",
        "count_status": "low",
        "defect_noticed": false
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-12-05",
        "count_status": "high",
        "defect_noticed": false
      }
    }
  ]
}
```

---

## Example 3: Mixed Activities (Quick Entry + AI Parsing)

```json
{
  "activities": [
    {
      "activity_type": "mortality",
      "activity_json": {
        "date": "2025-12-03",
        "count": 3,
        "disposal_method": "burial",
        "mortality_percent": 3
      }
    },
    {
      "activity_type": "disease_report",
      "value": "Found avian influenza in poultry shed 2 on 2025-12-03. Immediate quarantine measures taken."
    },
    {
      "activity_type": "feed_check",
      "activity_json": {
        "location": "poultry_shed_1",
        "feed_given_percent": 60,
        "feed_consumed_percent": 67,
        "date": "2025-12-03",
        "time": "10:00:00"
      }
    },
    {
      "activity_type": "visitor_entry",
      "activity_json": {
        "visitor_name": "Dr. Patel",
        "purpose": "health inspection",
        "ppe_used": "yes",
        "footbath_used": "yes",
        "entry_date": "2025-12-03",
        "entry_time": "14:00:00",
        "exit_date": "2025-12-03",
        "exit_time": "15:30:00"
      }
    }
  ]
}
```

---

## Example 4: Create All Missing Data for Compliance Report

```json
{
  "activities": [
    {
      "activity_type": "morbidity",
      "activity_json": {
        "date": "2025-11-05",
        "morbidity_reported": ["lethargy", "loss of appetite", "ruffled feathers"]
      }
    },
    {
      "activity_type": "morbidity",
      "activity_json": {
        "date": "2025-11-15",
        "morbidity_reported": ["blue ears", "cyanosis of ears", "respiratory distress"]
      }
    },
    {
      "activity_type": "morbidity",
      "activity_json": {
        "date": "2025-12-02",
        "morbidity_reported": ["weak birds", "diarrhea", "trembling"]
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-11-10",
        "count_status": "high",
        "defect_noticed": false
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-11-20",
        "count_status": "medium",
        "defect_noticed": true
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-12-01",
        "count_status": "low",
        "defect_noticed": false
      }
    },
    {
      "activity_type": "egg_production",
      "activity_json": {
        "date": "2025-12-05",
        "count_status": "high",
        "defect_noticed": false
      }
    }
  ]
}
```

---

## Response Format

**Success Response:**
```json
{
  "success": true,
  "data": {
    "total": 7,
    "created": 7,
    "failed": 0,
    "results": [
      {
        "index": 0,
        "success": true,
        "id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "activity_type": "morbidity"
      },
      {
        "index": 1,
        "success": true,
        "id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "activity_type": "morbidity"
      },
      ...
    ]
  },
  "message": "Bulk activity creation completed"
}
```

**Partial Error Response:**
```json
{
  "success": true,
  "data": {
    "total": 3,
    "created": 2,
    "failed": 1,
    "results": [
      {
        "index": 0,
        "success": true,
        "id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "activity_type": "morbidity"
      },
      {
        "index": 1,
        "success": true,
        "id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "activity_type": "egg_production"
      }
    ],
    "errors": [
      {
        "index": 2,
        "error": "activity_type is required"
      }
    ]
  },
  "message": "Bulk activity creation completed"
}
```

---

## Key Features

✅ **Supports both modes:**
- Quick entry mode (with `activity_json`)
- AI parsing mode (with `value`)

✅ **Error handling:**
- Returns detailed error info for each failed activity with its index
- Continues processing even if some activities fail
- Shows total created, failed counts

✅ **Flexible:**
- Mix different activity types in one request
- Mix AI parsing and quick entry modes
- Each activity processed independently

✅ **Batch metadata:**
- All bulk-created activities tagged with `meta.source: 'bulk-create'`
