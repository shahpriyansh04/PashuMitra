# Daily Checklist System

## Overview

The Daily Checklist system automatically tracks whether farmers have completed the required daily activities for their farm. When a farmer logs an activity that's part of the required checklist, the system automatically updates their daily checklist status.

---

## Required Daily Activities

### For Poultry Farmers: 5 Activities
1. ✓ Mortality
2. ✓ Morbidity
3. ✓ Footbath Disinfection
4. ✓ Feed Check
5. ✓ Egg Production

### For Pig Farmers: 4 Activities
1. ✓ Mortality
2. ✓ Morbidity
3. ✓ Footbath Disinfection
4. ✓ Feed Check

---

## How It Works

### 1. When Farmer Logs an Activity

**Endpoint:** `POST /activity/create`

**Request:**
```json
{
  "activity_type": "feed_check",
  "activity_json": {
    "location": "poultry_shed_1",
    "feed_given_percent": 60,
    "feed_consumed_percent": 67,
    "date": "2025-12-06",
    "time": "10:00:00"
  }
}
```

**Response includes:**
```json
{
  "success": true,
  "data": {
    "activity": { ... },
    "daily_checklist": {
      "date": "2025-12-06",
      "animal_type": "poultry",
      "total_required": 5,
      "total_completed": 1,
      "completion_percentage": 20,
      "checklist_completed": false,
      "completed_activities": ["feed_check"],
      "pending_activities": ["mortality", "morbidity", "footbath_disinfection", "egg_production"]
    }
  },
  "message": "Activity logged"
}
```

---

## Endpoints

### 1. Get Today's Daily Checklist

**Endpoint:** `GET /activity/daily-checklist/today`

**Headers:**
```
Authorization: Bearer <JWT_TOKEN>
```

**Response (if checklist doesn't exist):**
```json
{
  "success": true,
  "data": {
    "date": "2025-12-06",
    "animal_type": "poultry",
    "total_required": 5,
    "total_completed": 0,
    "completion_percentage": 0,
    "checklist_completed": false,
    "pending_activities": [
      "mortality",
      "morbidity",
      "footbath_disinfection",
      "feed_check",
      "egg_production"
    ],
    "completed_activities": [],
    "message": "No activities logged yet today"
  },
  "message": "Today's checklist template"
}
```

**Response (if activities logged):**
```json
{
  "success": true,
  "data": {
    "date": "2025-12-06",
    "animal_type": "poultry",
    "total_required": 5,
    "total_completed": 3,
    "completion_percentage": 60,
    "checklist_completed": false,
    "completed_at": null,
    "activities": {
      "mortality": {
        "completed": true,
        "activity_id": "65a1b2c3d4e5f6g7h8i9j0k1",
        "completed_at": "2025-12-06T08:15:00Z"
      },
      "morbidity": {
        "completed": true,
        "activity_id": "65a1b2c3d4e5f6g7h8i9j0k2",
        "completed_at": "2025-12-06T09:30:00Z"
      },
      "footbath_disinfection": {
        "completed": true,
        "activity_id": "65a1b2c3d4e5f6g7h8i9j0k3",
        "completed_at": "2025-12-06T10:00:00Z"
      },
      "feed_check": {
        "completed": false,
        "activity_id": null,
        "completed_at": null
      },
      "egg_production": {
        "completed": false,
        "activity_id": null,
        "completed_at": null
      }
    },
    "pending_activities": ["feed_check", "egg_production"],
    "completed_activities": ["mortality", "morbidity", "footbath_disinfection"]
  },
  "message": "Today's daily checklist"
}
```

---

### 2. Get Checklist for Specific Date

**Endpoint:** `GET /activity/daily-checklist/:date`

**Parameters:**
- `date` (required): Date in format `YYYY-MM-DD`

**Example:** `GET /activity/daily-checklist/2025-12-05`

**Notes:**
- Can only view past or today's dates
- Cannot view future dates
- Returns 404 if no checklist exists for that date

---

### 3. Get Monthly Checklist Summary

**Endpoint:** `GET /activity/daily-checklist-summary/:year/:month`

**Parameters:**
- `year` (required): 4-digit year (e.g., 2025)
- `month` (required): 2-digit month (e.g., 12 for December)

**Example:** `GET /activity/daily-checklist-summary/2025/12`

**Response:**
```json
{
  "success": true,
  "data": {
    "period": "2025-12",
    "total_days": 6,
    "completed_days": 2,
    "incomplete_days": 4,
    "average_completion_percentage": 65,
    "compliance_rate": 33,
    "activity_completion_stats": [
      {
        "activity": "mortality",
        "completed": 6,
        "total": 6,
        "percentage": 100
      },
      {
        "activity": "morbidity",
        "completed": 5,
        "total": 6,
        "percentage": 83
      },
      {
        "activity": "footbath_disinfection",
        "completed": 4,
        "total": 6,
        "percentage": 67
      },
      {
        "activity": "feed_check",
        "completed": 3,
        "total": 6,
        "percentage": 50
      },
      {
        "activity": "egg_production",
        "completed": 3,
        "total": 6,
        "percentage": 50
      }
    ],
    "daily_breakdown": [
      {
        "date": "2025-12-01",
        "completion_percentage": 100,
        "checklist_completed": true
      },
      {
        "date": "2025-12-02",
        "completion_percentage": 60,
        "checklist_completed": false
      },
      ...
    ]
  },
  "message": "Monthly summary for 2025-12"
}
```

---

## Key Features

✅ **Automatic Tracking**
- Activities automatically mark checklist items when logged
- Only first log of an activity type per day marks it as complete
- Multiple logs of same type don't re-trigger checklist update

✅ **Animal Type Aware**
- Pig farmers: 4 required activities
- Poultry farmers: 5 required activities
- System auto-detects based on farmer's species type

✅ **Server Timezone**
- All dates handled in server timezone
- Today is determined by server's current date
- Cannot log activities for future dates

✅ **Comprehensive Stats**
- Daily completion percentage
- Monthly compliance rate
- Per-activity completion statistics
- Visual progress tracking

✅ **Cannot Backdate**
- Once a day passes, cannot create new logs for that day
- Can only view historical checklists (read-only)

---

## Examples

### Scenario 1: Farmer Logs Feed Check

**Time: 10:00 AM on 2025-12-06**

Request:
```json
POST /activity/create
{
  "activity_type": "feed_check",
  "activity_json": {
    "location": "poultry_shed_1",
    "feed_given_percent": 60,
    "feed_consumed_percent": 67,
    "date": "2025-12-06",
    "time": "10:00:00"
  }
}
```

Response shows:
- Activity created ✓
- Checklist now shows 1/5 complete (20%)
- Pending: mortality, morbidity, footbath_disinfection, egg_production

---

### Scenario 2: Farmer Completes All Activities

**By 4:00 PM on 2025-12-06**

After logging all 5 activities, the response shows:
```json
{
  "daily_checklist": {
    "total_completed": 5,
    "completion_percentage": 100,
    "checklist_completed": true,
    "completed_at": "2025-12-06T16:30:00Z"
  }
}
```

---

### Scenario 3: View December Compliance

**Request:** `GET /activity/daily-checklist-summary/2025/12`

Shows:
- Total days with checklists: 31
- Fully completed days: 25
- Compliance rate: 80.6%
- Which activity is most often missed
- Trend data for the month

---

## Data Model

**DailyChecklist Collection:**
```javascript
{
  farmer_id: ObjectId,
  date: String (YYYY-MM-DD),
  animal_type: String (pig | poultry | both),
  total_required: Number,
  total_completed: Number,
  completion_percentage: Number,
  checklist_completed: Boolean,
  activities: {
    mortality: {
      completed: Boolean,
      activity_id: ObjectId,
      completed_at: Date
    },
    morbidity: { ... },
    footbath_disinfection: { ... },
    feed_check: { ... },
    egg_production: { ... }
  },
  created_at: Date,
  updated_at: Date,
  completed_at: Date
}
```

---

## API Summary

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/activity/daily-checklist/today` | GET | Get today's checklist | ✓ |
| `/activity/daily-checklist/:date` | GET | Get specific date checklist | ✓ |
| `/activity/daily-checklist-summary/:year/:month` | GET | Monthly compliance report | ✓ |

---

## Notes

- Checklist items are marked complete on **first log only** per day
- Multiple logs of same activity type don't update the timestamp
- Cannot view checklists for future dates
- All timestamps stored in UTC
- Pig farmers automatically have egg_production marked as "N/A"
