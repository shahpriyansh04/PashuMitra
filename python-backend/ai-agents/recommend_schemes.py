import json
import re
from typing import Dict, List, Any


def load_schemes(json_file="government_schemes_detailed.json"):
    """Load schemes from JSON file"""
    with open(json_file, 'r', encoding='utf-8') as f:
        return json.load(f)


def calculate_scheme_score(scheme_data: Dict, user_profile: Dict) -> Dict:
    """
    Calculate a relevance score for a scheme based on user profile
    Returns: {score: int, matching_criteria: list, missing_criteria: list}
    """
    score = 0
    matching_criteria = []
    missing_criteria = []
    
    eligibility = scheme_data.get('eligibilityDescription', '').lower()
    tags = [tag.lower() for tag in scheme_data.get('tags', [])]
    scheme_name = scheme_data.get('schemeName', '').lower()
    
    # Extract user profile data
    state = user_profile.get('location', {}).get('state', '').lower()
    category = user_profile.get('personal_details', {}).get('category', '').lower()
    gender = user_profile.get('personal_details', {}).get('gender', '').lower()
    annual_income = user_profile.get('personal_details', {}).get('annual_income')
    land_size = user_profile.get('location', {}).get('land_size_acres', 0)
    species_type = user_profile.get('species', {}).get('species_type', '').lower()
    has_loan = user_profile.get('financial_profile', {}).get('has_loan', False)
    seeking_loan = user_profile.get('financial_profile', {}).get('seeking_loan', False)
    
    # Poultry-specific details
    production_type = None
    flock_size = None
    if species_type == 'poultry':
        poultry_details = user_profile.get('species', {}).get('poultry_details', {})
        production_type = poultry_details.get('production_type', '').lower()
        flock_size = poultry_details.get('flock_size', 0)
    
    # Pig-specific details
    herd_size = None
    if species_type == 'pig':
        pig_details = user_profile.get('species', {}).get('pig_details', {})
        herd_size = pig_details.get('herd_size', 0)
    
    
    # === CRITICAL CRITERIA (High Weight) ===
    
    # 1. Species Type Matching (30 points)
    if species_type == 'poultry':
        if any(keyword in eligibility or keyword in ' '.join(tags) or keyword in scheme_name 
               for keyword in ['poultry', 'chicken', 'broiler', 'layer', 'bird']):
            score += 30
            matching_criteria.append(f"✓ Matches species: Poultry")
        elif any(keyword in eligibility or keyword in ' '.join(tags) 
                 for keyword in ['pig', 'swine', 'boar', 'sow']):
            score -= 20  # Penalty for wrong species
            missing_criteria.append("✗ Scheme is for pigs, user has poultry")
            
    elif species_type == 'pig':
        if any(keyword in eligibility or keyword in ' '.join(tags) or keyword in scheme_name 
               for keyword in ['pig', 'swine', 'boar', 'sow', 'piggery']):
            score += 30
            matching_criteria.append(f"✓ Matches species: Pig")
        elif any(keyword in eligibility or keyword in ' '.join(tags) 
                 for keyword in ['poultry', 'chicken', 'broiler', 'layer']):
            score -= 20  # Penalty for wrong species
            missing_criteria.append("✗ Scheme is for poultry, user has pigs")
    
    
    # 2. State/Central Scheme (25 points)
    if 'central' in eligibility or 'all states' in eligibility or 'national' in scheme_name.lower():
        score += 25
        matching_criteria.append("✓ Central scheme (applicable nationwide)")
    elif state and state in eligibility:
        score += 25
        matching_criteria.append(f"✓ State-specific scheme for {state.title()}")
    elif any(other_state in eligibility for other_state in ['chhattisgarh', 'arunachal', 'uttarakhand']):
        score -= 15  # Penalty for state-specific scheme from different state
        missing_criteria.append("✗ Scheme is state-specific (not applicable)")
    
    
    # 3. Category Eligibility (20 points)
    if 'scheduled caste' in eligibility or 'sc' in eligibility or 'scheduled tribe' in eligibility or 'st' in eligibility:
        if category in ['sc', 'st', 'scheduled caste', 'scheduled tribe']:
            score += 20
            matching_criteria.append(f"✓ Category matches: {category.upper()}")
        else:
            score -= 25  # Strong penalty - scheme is ONLY for SC/ST
            missing_criteria.append(f"✗ Scheme requires SC/ST category (user is {category.upper()})")
    elif 'obc' in eligibility or 'other backward' in eligibility:
        if category == 'obc':
            score += 20
            matching_criteria.append("✓ Category matches: OBC")
        else:
            score -= 10
            missing_criteria.append(f"✗ Scheme prefers OBC category (user is {category.upper()})")
    elif 'all' in eligibility and 'categor' in eligibility:
        score += 15
        matching_criteria.append("✓ Open to all categories")
    else:
        score += 10  # Neutral - no specific category restriction
        matching_criteria.append("✓ No category restriction")
    
    
    # 4. Income Eligibility (20 points)
    if annual_income is not None:
        # Check for income limits in eligibility
        income_limit_match = re.search(r'₹\s*([0-9,]+)', eligibility)
        if income_limit_match:
            limit_str = income_limit_match.group(1).replace(',', '')
            try:
                income_limit = int(limit_str)
                if annual_income <= income_limit:
                    score += 20
                    matching_criteria.append(f"✓ Income (₹{annual_income:,}) within limit (₹{income_limit:,})")
                else:
                    score -= 15
                    missing_criteria.append(f"✗ Income (₹{annual_income:,}) exceeds limit (₹{income_limit:,})")
            except:
                pass
        
        # Check for BPL requirement
        if 'below poverty line' in eligibility or 'bpl' in eligibility:
            if annual_income < 180000:  # BPL threshold
                score += 15
                matching_criteria.append("✓ Eligible for BPL schemes")
            else:
                score -= 20
                missing_criteria.append("✗ Scheme requires BPL status")
        else:
            score += 10  # Bonus for schemes without income restriction
            matching_criteria.append("✓ No strict income restriction")
    
    
    # === MODERATE CRITERIA (Medium Weight) ===
    
    # 5. Entrepreneur/Individual Eligibility (15 points)
    if 'entrepreneur' in eligibility or 'individual' in eligibility:
        score += 15
        matching_criteria.append("✓ Open to individual farmers/entrepreneurs")
    
    if 'self help group' in eligibility or 'shg' in eligibility:
        score += 5
        matching_criteria.append("✓ SHG eligible (can form group)")
    
    
    # 6. Gender Preference (10 points)
    if 'women' in eligibility or 'female' in eligibility:
        if gender == 'female':
            score += 10
            matching_criteria.append("✓ Women-focused scheme")
        else:
            score += 0  # No penalty, but no bonus
    
    
    # 7. Financial Requirements (15 points)
    if 'bank loan' in eligibility or 'financing' in eligibility:
        if seeking_loan or has_loan:
            score += 10
            matching_criteria.append("✓ Provides loan/financing support")
        else:
            score += 5
            matching_criteria.append("⚠ Loan-based scheme (may need bank loan)")
    
    if 'self-financ' in eligibility:
        if not has_loan:
            score += 10
            matching_criteria.append("✓ Self-financing option available")
    
    if 'subsidy' in eligibility or 'grant' in scheme_name.lower():
        score += 10
        matching_criteria.append("✓ Provides subsidy/grant")
    
    
    # === SPECIFIC FARM DETAILS (Bonus Points) ===
    
    # 8. Poultry-specific criteria (10 points)
    if species_type == 'poultry' and production_type:
        if production_type == 'broilers' and ('broiler' in eligibility or 'broiler' in ' '.join(tags)):
            score += 10
            matching_criteria.append(f"✓ Matches production type: Broilers")
        elif production_type == 'layers' and ('layer' in eligibility or 'layer' in ' '.join(tags)):
            score += 10
            matching_criteria.append(f"✓ Matches production type: Layers")
    
    # Check flock size requirements
    if flock_size and species_type == 'poultry':
        if '1000' in eligibility or '1,000' in eligibility:
            if flock_size >= 1000:
                score += 8
                matching_criteria.append(f"✓ Flock size ({flock_size}) meets requirement")
            else:
                score -= 5
                missing_criteria.append(f"⚠ May need larger flock (current: {flock_size})")
    
    
    # 9. Pig-specific criteria (10 points)
    if species_type == 'pig' and herd_size:
        if '100 sow' in eligibility or '25 boar' in eligibility:
            if herd_size >= 100:
                score += 10
                matching_criteria.append(f"✓ Herd size ({herd_size}) meets requirement")
            else:
                score -= 5
                missing_criteria.append(f"⚠ May need larger herd (current: {herd_size})")
    
    
    # 10. Land Requirement (8 points)
    if 'land' in eligibility:
        if land_size > 0:
            score += 8
            matching_criteria.append(f"✓ Has land ({land_size} acres)")
        else:
            score -= 5
            missing_criteria.append("⚠ Scheme may require land ownership")
    
    
    # === PENALTY FOR GOVERNMENT AGENCIES ONLY ===
    if 'state livestock agencies' in eligibility or 'livestock board' in eligibility or 'animal husbandry department' in eligibility:
        score -= 30
        missing_criteria.append("✗ Scheme is for government agencies only (not for farmers)")
    
    
    # === BONUS FOR TRAINING/EXPERIENCE ===
    if 'training' in scheme_name.lower() or 'training' in eligibility:
        score += 5
        matching_criteria.append("✓ Provides training opportunities")
    
    
    # Ensure score is non-negative
    score = max(0, score)
    
    return {
        'score': score,
        'matching_criteria': matching_criteria,
        'missing_criteria': missing_criteria
    }


def recommend_schemes(user_profile: Dict, schemes_data: Dict, top_n: int = 8) -> List[Dict]:
    """
    Recommend top N schemes based on user profile
    Returns: List of recommended schemes with scores and reasons
    """
    recommendations = []
    
    for slug, scheme_data in schemes_data.items():
        scoring = calculate_scheme_score(scheme_data, user_profile)
        
        recommendations.append({
            'slug': slug,
            '_id': scheme_data.get('_id'),
            'schemeName': scheme_data.get('schemeName'),
            'briefDescription': scheme_data.get('briefDescription'),
            'tags': scheme_data.get('tags'),
            'score': scoring['score'],
            'matching_criteria': scoring['matching_criteria'],
            'missing_criteria': scoring['missing_criteria'],
            'benefits': scheme_data.get('benefits'),
            'eligibilityDescription': scheme_data.get('eligibilityDescription'),
            'applicationProcess': scheme_data.get('applicationProcess'),
            'documentsRequired': scheme_data.get('documentsRequired'),
            'references': scheme_data.get('references')
        })
    
    # Sort by score (descending)
    recommendations.sort(key=lambda x: x['score'], reverse=True)
    
    # Return top N
    return recommendations[:top_n]


def print_recommendations(recommendations: List[Dict]):
    """Pretty print recommendations"""
    print("\n" + "="*80)
    print("TOP RECOMMENDED SCHEMES")
    print("="*80)
    
    for i, rec in enumerate(recommendations, 1):
        print(f"\n{'='*80}")
        print(f"RANK #{i} | SCORE: {rec['score']} points")
        print(f"{'='*80}")
        print(f"Scheme: {rec['schemeName']}")
        print(f"Slug: {rec['slug']}")
        print(f"\nDescription: {rec['briefDescription']}")
        
        print(f"\n✓ MATCHING CRITERIA ({len(rec['matching_criteria'])}):")
        for criterion in rec['matching_criteria']:
            print(f"  {criterion}")
        
        if rec['missing_criteria']:
            print(f"\n✗ MISSING CRITERIA ({len(rec['missing_criteria'])}):")
            for criterion in rec['missing_criteria']:
                print(f"  {criterion}")
        
        print(f"\nTags: {', '.join(rec['tags'])}")


def main():
    """Main function to test recommendation engine"""
    
    # Sample user profile (Vedica's profile)
    user_profile = {
        "personal_details": {
            "name": "Vedica Naduvallappil Mrudul",
            "phone": "8828250125",
            "email": "",
            "gender": "female",
            "category": "General",  # Changed from OBC
            "annual_income": 150000  # Set income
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
            "land_size_acres": 0.5,  # Changed from 0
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
                "production_type": None,
                "herd_size": None,
                "housing_type": None
            }
        },
        "monitoring": {
            "sensors": [],
            "monitoring_equipment": []
        },
        "financial_profile": {
            "has_loan": False,
            "has_insurance": False,
            "loan_type": None,
            "insurance_type": None,
            "seeking_loan": True,  # Added
            "can_provide_bank_guarantee": False  # Added
        },
        "role": "farmer"
    }
    
    # Load schemes
    schemes_data = load_schemes()
    
    print(f"\nAnalyzing {len(schemes_data)} schemes for user: {user_profile['personal_details']['name']}")
    print(f"Species: {user_profile['species']['species_type'].title()}")
    print(f"Production Type: {user_profile['species']['poultry_details']['production_type'].title()}")
    print(f"State: {user_profile['location']['state']}")
    print(f"Category: {user_profile['personal_details']['category']}")
    
    # Get recommendations
    recommendations = recommend_schemes(user_profile, schemes_data, top_n=8)
    
    # Print recommendations
    print_recommendations(recommendations)
    
    # Save to JSON
    output_file = "recommended_schemes_vedica.json"
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(recommendations, f, indent=2, ensure_ascii=False)
    
    print(f"\n{'='*80}")
    print(f"✓ Recommendations saved to: {output_file}")
    print(f"{'='*80}\n")
    
    return recommendations


if __name__ == "__main__":
    main()
