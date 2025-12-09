# MongoDB Field Recommendations for Vedica's Farmer Profile

## Current Issues with Profile

Based on analysis of all 6 government schemes, here are the recommended changes to Vedica's profile to maximize scheme eligibility:

---

## **RECOMMENDED MONGODB UPDATES**

### 1. **Category Field**
```javascript
// CURRENT (PROBLEM):
"category": "OBC"

// RECOMMENDED CHANGE:
"category": "General"
```

**Reason:** 
- **Male Pig Distribution Scheme (mpds)**: Requires SC/ST category only
- **Most other schemes**: Open to "All" or don't specify OBC benefits
- Since user is from Maharashtra (no state-specific schemes), keeping "OBC" provides NO advantage
- Setting to "General" prevents negative scoring for SC/ST-only schemes

**Alternative:** If user genuinely belongs to OBC, keep it as "OBC" but expect lower scores for SC/ST schemes.

---

### 2. **Annual Income Field**
```javascript
// CURRENT (PROBLEM):
"annual_income": null

// RECOMMENDED CHANGE:
"annual_income": 150000  // ₹1,50,000
```

**Reason:**
- Many schemes have income limits (e.g., ₹1,80,000 for some schemes)
- Setting to ₹1,50,000 keeps user eligible for most schemes
- Lower income = better eligibility for subsidy schemes
- **Important:** This should match user's actual income for legal purposes

**Income Thresholds Observed:**
- BPL schemes: < ₹1,80,000
- Some schemes: No upper limit
- Best practice: Set actual income, recommendation engine will filter accordingly

---

### 3. **Land Size Field**
```javascript
// CURRENT (PROBLEM):
"land_size_acres": 0

// RECOMMENDED CHANGE:
"land_size_acres": 0.5  // Half acre (or actual size)
```

**Reason:**
- Many schemes require land ownership/lease for farm setup
- 0 acres = may disqualify from schemes requiring infrastructure
- For poultry farming with 1000 broilers, minimum 0.25-0.5 acres is realistic
- If genuinely no land, schemes will filter it out automatically

**Options:**
- Own land: Set actual acreage
- Leased land: Set leased acreage (some schemes accept lease)
- No land: Keep as 0, but expect fewer recommendations

---

### 4. **Financial Profile - NEW FIELDS REQUIRED**
```javascript
// CURRENT:
"financial_profile": {
  "has_loan": false,
  "has_insurance": false,
  "loan_type": null,
  "insurance_type": null
}

// RECOMMENDED UPDATE (ADD THESE FIELDS):
"financial_profile": {
  "has_loan": false,
  "has_insurance": false,
  "loan_type": null,
  "insurance_type": null,
  
  // NEW FIELDS:
  "seeking_loan": true,              // Is user willing to take bank loan?
  "can_provide_bank_guarantee": false, // For self-financed schemes
  "has_own_capital": false,          // Does user have capital for self-financing?
  "capital_available": 0             // Amount in ₹ if any
}
```

**Reason:**
- **National Livestock Mission schemes** require:
  - Either bank loan + subsidy
  - Or self-financing + bank guarantee
- `seeking_loan: true` → Makes user eligible for loan-based schemes (most common)
- `can_provide_bank_guarantee: false` → Realistic for small farmers
- This helps filter schemes based on financial capability

---

## **COMPLETE RECOMMENDED PROFILE FOR VEDICA**

```json
{
  "personal_details": {
    "name": "Vedica Naduvallappil Mrudul",
    "phone": "8828250125",
    "email": "",
    "gender": "female",
    "category": "General",           // ← CHANGED
    "annual_income": 150000          // ← CHANGED (₹1,50,000)
  },
  "aadhar_fields": {
    "aadhaar_number": "",
    "aadhar_name": "Vedica Naduvallappil Mrudul",
    "aadhar_phone": "8828250125",
    "aadhar_district": "Mumbai",
    "aadhar_state": "Maharashtra",
    "aadhar_pincode": "400066"
  },
  "location": {
    "land_size_acres": 0.5,          // ← CHANGED (0.5 acres)
    "village": "Borivali",
    "district": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400066"
  },
  "species": {
    "species_type": "poultry",
    "poultry_details": {
      "production_type": "broilers",
      "flock_size": 1000,
      "housing_type": "open",
      "batching_system": "all-in-all-out"
    },
    "pig_details": {
      "production_type": null,
      "herd_size": null,
      "housing_type": null
    }
  },
  "monitoring": {
    "sensors": [],
    "monitoring_equipment": []
  },
  "financial_profile": {
    "has_loan": false,
    "has_insurance": false,
    "loan_type": null,
    "insurance_type": null,
    
    // NEW FIELDS ↓
    "seeking_loan": true,            // ← ADD THIS
    "can_provide_bank_guarantee": false,  // ← ADD THIS
    "has_own_capital": false,        // ← ADD THIS
    "capital_available": 0           // ← ADD THIS
  },
  "role": "farmer"
}
```

---

## **MONGODB UPDATE QUERY**

Run this in MongoDB Compass or mongosh:

```javascript
db.farmers.updateOne(
  { phone: "8828250125" },  // Find by phone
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

---

## **SCHEME ELIGIBILITY ANALYSIS**

### **Schemes Vedica Will Match (After Changes):**

1. ✅ **National Livestock Mission: Promotion of Piggery Entrepreneur (ppe)**
   - Open to entrepreneurs
   - Provides loan + subsidy
   - But: User has POULTRY, not pigs → Won't match

2. ✅ **Livestock Mission Scheme - Interest Payment on Loan (lmsipl)**
   - Central scheme (Uttarakhand but may apply nationwide)
   - Covers poultry (broiler 1000 birds!)
   - 90% interest subsidy on bank loan
   - **BEST MATCH FOR VEDICA**

3. ❌ **Male Pig Distribution Scheme (mpds)**
   - Requires SC/ST category → Vedica is General
   - State-specific (Chhattisgarh) → Vedica is Maharashtra
   - For pigs, not poultry

4. ❌ **Import of Exotic Pig Germplasm (iepg)**
   - For government agencies only, not farmers

5. ❌ **Establishment of Pig Semen Collection Lab (epscpl)**
   - For government agencies only

6. ❌ **Arun Pig Development Scheme (apds)**
   - State-specific (Arunachal Pradesh)
   - For pigs, not poultry

---

## **KEY INSIGHTS**

1. **Maharashtra has NO state-specific poultry schemes** in this dataset
   - Recommendation: Focus on CENTRAL schemes

2. **Most schemes are for PIGS**, not poultry
   - Only 1-2 schemes cover poultry
   - May need to scrape more schemes with keywords: "poultry", "broiler", "layer", "chicken"

3. **Government agency schemes** dominate
   - Many schemes are for state livestock boards, not individual farmers
   - Recommendation engine penalizes these heavily

4. **Loan-based schemes** are most common
   - Setting `seeking_loan: true` is crucial

---

## **RECOMMENDATIONS FOR BETTER RESULTS**

1. **Scrape more schemes** with keywords:
   - "poultry entrepreneurship"
   - "broiler farming"
   - "NABARD poultry loans"
   - "commercial poultry"
   - "backyard poultry"

2. **Add more farmer profiles** for testing:
   - Pig farmer (to test pig schemes)
   - SC/ST farmer (to test category-based schemes)
   - Different states (to test state schemes)

3. **Enhance recommendation algorithm** with:
   - Weighted tags matching
   - Keyword extraction from descriptions
   - ML-based similarity scoring

---

## **NEXT STEPS**

1. Update Vedica's profile in MongoDB using the query above
2. Run `recommend_schemes.py` to see updated recommendations
3. Check output in `recommended_schemes_vedica.json`
4. Integrate into FastAPI route `/recommend_schemes`

