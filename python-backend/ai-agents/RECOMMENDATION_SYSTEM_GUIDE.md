# Government Schemes Recommendation System - Quick Start Guide

## 📋 **What I Created**

### 1. **`recommend_schemes.py`** - Recommendation Engine
- **Smart scoring algorithm** that analyzes user profile against scheme eligibility
- **Weights multiple factors**:
  - Species type (Poultry/Pig) - 30 points
  - State/Central applicability - 25 points  
  - Category (SC/ST/OBC/General) - 20 points
  - Income limits - 20 points
  - Gender preference - 10 points
  - Loan/financing options - 15 points
  - Flock/herd size requirements - 10 points
- **Returns top 8** most relevant schemes with detailed matching criteria

### 2. **MongoDB Field Recommendations** (`MONGODB_FIELD_RECOMMENDATIONS.md`)
- Complete guide on what fields to update in Vedica's profile
- Rationale for each change
- MongoDB update query ready to run

### 3. **FastAPI Routes** (Added to `main.py`)
- `GET /get_all_schemes` - Returns all schemes (cached or fresh scrape)
- `POST /recommend_schemes` - Returns personalized recommendations

---

## 🚀 **Quick Setup**

### Step 1: Update MongoDB (Vedica's Profile)

Run this in MongoDB Compass or mongosh:

```javascript
db.farmers.updateOne(
  { phone: "8828250125" },
  {
    $set: {
      "personal_details.category": "General",
      "personal_details.annual_income": 150000,
      "location.land_size_acres": 0.5,
      "financial_profile.seeking_loan": true,
      "financial_profile.can_provide_bank_guarantee": false,
      "financial_profile.has_own_capital": false,
      "financial_profile.capital_available": 0
    }
  }
)
```

### Step 2: Test Recommendation Engine

```bash
cd python-backend/ai-agents
python recommend_schemes.py
```

This will:
- Analyze all 6 schemes
- Score them based on Vedica's profile
- Print top 8 recommendations with reasons
- Save results to `recommended_schemes_vedica.json`

### Step 3: Test FastAPI Endpoints

Start FastAPI:
```bash
python main.py
```

#### Get All Schemes:
```bash
curl http://localhost:8000/get_all_schemes
```

#### Get Recommendations:
```bash
curl -X POST http://localhost:8000/recommend_schemes \
  -H "Content-Type: application/json" \
  -d '{
    "personal_details": {
      "category": "General",
      "gender": "female",
      "annual_income": 150000
    },
    "location": {
      "state": "Maharashtra",
      "land_size_acres": 0.5
    },
    "species": {
      "species_type": "poultry",
      "poultry_details": {
        "production_type": "broilers",
        "flock_size": 1000
      }
    },
    "financial_profile": {
      "has_loan": false,
      "seeking_loan": true
    }
  }'
```

---

## 📊 **Scoring Logic Explained**

### High Priority Factors (Game Changers):
1. **Species Matching** (30 pts)
   - Perfect match: +30
   - Wrong species: -20 (penalty)

2. **State/Central Eligibility** (25 pts)
   - Central scheme: +25
   - State match: +25
   - Wrong state: -15

3. **Category Requirement** (20 pts)
   - SC/ST only scheme for non-SC/ST: -25 (strong penalty)
   - Category match: +20

4. **Income Eligibility** (20 pts)
   - Within limit: +20
   - Exceeds limit: -15
   - No limit: +10

### Medium Priority:
- Entrepreneur/Individual eligibility: +15
- Gender preference (women): +10
- Loan/subsidy availability: +15
- Production type match (broiler/layer): +10

### Penalties:
- Government agencies only: -30
- Wrong species: -20
- SC/ST requirement when not applicable: -25

---

## 🎯 **Expected Results for Vedica**

Based on current 6 schemes:

### ✅ **Top Match:**
**Livestock Mission Scheme - Interest Payment on Loan (lmsipl)**
- Score: ~85-90 points
- Why: Central scheme, covers poultry broilers (1000 birds), 90% interest subsidy
- Matching: Species ✓, Flock size ✓, Loan support ✓, Gender ✓

### ❌ **Will Be Filtered Out:**
1. **Male Pig Distribution Scheme** - Wrong species (pig), SC/ST only
2. **Pig-related schemes** - Species mismatch
3. **Government agency schemes** - Not for individual farmers
4. **State-specific schemes** - Not from Maharashtra

---

## 🔧 **Customization Options**

### Adjust Scoring Weights:
Edit `recommend_schemes.py` lines 50-150 to change point values:
```python
# Example: Make gender preference more important
if gender == 'female':
    score += 20  # Changed from 10
```

### Change Number of Recommendations:
```python
# In main.py or recommend_schemes.py
recommendations = recommend_schemes(user_profile, schemes_data, top_n=10)  # Changed from 8
```

### Add New Criteria:
Add new scoring logic in `calculate_scheme_score()` function:
```python
# Example: Bonus for schemes with online application
if 'online' in application_process.lower():
    score += 5
    matching_criteria.append("✓ Online application available")
```

---

## 📝 **MongoDB Schema Updates Needed**

Add these fields to your farmer schema:

```javascript
financial_profile: {
  has_loan: Boolean,
  has_insurance: Boolean,
  loan_type: String,
  insurance_type: String,
  
  // NEW FIELDS:
  seeking_loan: Boolean,           // Default: false
  can_provide_bank_guarantee: Boolean,  // Default: false
  has_own_capital: Boolean,        // Default: false
  capital_available: Number        // Default: 0
}
```

---

## 🚨 **Important Notes**

1. **Limited Schemes**: Current dataset has only 6 schemes, mostly for pigs
   - Recommendation: Scrape more schemes with "poultry", "broiler", "NABARD"

2. **Maharashtra-Specific**: No Maharashtra state schemes found
   - Focus on Central schemes for now

3. **Production Scale**: Vedica has 1000 broilers, which matches commercial schemes
   - Small-scale farmers may need different schemes

4. **Income Verification**: Set actual income values for legal compliance

---

## 🔮 **Future Enhancements**

1. **ML-Based Scoring**: Use scikit-learn for trained recommendation model
2. **NLP Matching**: Use sentence transformers for semantic similarity
3. **User Feedback**: Track which schemes users apply to, improve scoring
4. **Multi-State Support**: Handle farmers with operations in multiple states
5. **Real-Time Updates**: Auto-fetch new schemes periodically

---

## 📞 **Testing Commands**

```bash
# Test recommendation engine standalone
python recommend_schemes.py

# Start FastAPI
python main.py

# Test endpoints
curl http://localhost:8000/get_all_schemes
curl -X POST http://localhost:8000/recommend_schemes -H "Content-Type: application/json" -d @test_profile.json

# Check logs
tail -f logs/recommendations.log  # If you add logging
```

---

## ✅ **Success Criteria**

Your system is working correctly if:
- ✓ Vedica gets 3-5 relevant poultry schemes in top 8
- ✓ Pig schemes score lowest (species mismatch)
- ✓ SC/ST-only schemes are filtered out or penalized
- ✓ Central schemes rank higher than state schemes
- ✓ Loan-based schemes appear (since seeking_loan: true)

---

**Created by:** AI Assistant  
**Date:** December 9, 2025  
**Version:** 1.0
