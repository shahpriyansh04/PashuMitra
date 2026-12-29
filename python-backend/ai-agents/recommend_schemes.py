import json
import re
from typing import Dict, List

from config import Config
from scrape_disease_data import STATE_MAPPING


POULTRY_WORDS = ('poultry', 'chicken', 'broiler', 'layer', 'bird', 'hen', 'chick', 'backyard')
PIG_WORDS = ('pig', 'swine', 'boar', 'sow', 'piggery', 'piggeries', 'pork')
OTHER_ANIMAL_WORDS = ('goat', 'sheep', 'cattle', 'cow', 'buffalo', 'dairy', 'fish', 'fisheries', 'fishery', 'bull', 'calf', 'camel', 'horse', 'milk', 'duck', 'rabbit')
STATES = tuple(s["state_name"].lower() for s in STATE_MAPPING)


def has_word(text: str, *words: str) -> bool:
    """Whole-word search: 'sc' must not match 'scheme', nor 'st' match 'state'."""
    return any(re.search(rf"\b{re.escape(word)}s?\b", text) for word in words)


def load_schemes(json_file=Config.SCHEMES_FILE):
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
    
    eligibility = (scheme_data.get('eligibilityDescription') or '').lower()
    tags = [tag.lower() for tag in scheme_data.get('tags') or []]
    scheme_name = (scheme_data.get('schemeName') or '').lower()
    text = ' '.join([eligibility, scheme_name, *tags])
    
    # Extract user profile data
    state = (user_profile.get('location', {}).get('state') or '').lower()
    category = (user_profile.get('personal_details', {}).get('category') or '').lower()
    gender = (user_profile.get('personal_details', {}).get('gender') or '').lower()
    annual_income = user_profile.get('personal_details', {}).get('annual_income')
    land_size = user_profile.get('location', {}).get('land_size_acres') or 0
    species_type = (user_profile.get('species', {}).get('species_type') or '').lower()
    has_loan = user_profile.get('financial_profile', {}).get('has_loan', False)
    seeking_loan = user_profile.get('financial_profile', {}).get('seeking_loan', False)
    
    # Poultry-specific details
    production_type = None
    flock_size = None
    if species_type == 'poultry':
        poultry_details = user_profile.get('species', {}).get('poultry_details', {})
        production_type = (poultry_details.get('production_type') or '').lower()
        flock_size = poultry_details.get('flock_size') or 0
    
    # Pig-specific details
    herd_size = None
    if species_type == 'pig':
        pig_details = user_profile.get('species', {}).get('pig_details', {})
        herd_size = pig_details.get('herd_size') or 0
    
    
    # === CRITICAL CRITERIA (High Weight) ===
    
    # 1. Species Type Matching (30 points)
    own_words, other_words, own, other = (
        (PIG_WORDS, POULTRY_WORDS, 'Pig', 'poultry') if species_type == 'pig' else
        (POULTRY_WORDS, PIG_WORDS, 'Poultry', 'pigs') if species_type == 'poultry' else
        (POULTRY_WORDS + PIG_WORDS, (), 'Poultry or pig', '')
    )
    if has_word(text, *own_words):
        score += 30
        matching_criteria.append(f"✓ Matches species: {own}")
    elif has_word(text, *other_words):
        score -= 20  # Penalty for wrong species
        missing_criteria.append(f"✗ Scheme is for {other}")
    elif has_word(f"{scheme_name} {' '.join(tags)}", *OTHER_ANIMAL_WORDS):
        score -= 20
        missing_criteria.append("✗ Scheme is for other animals")

    # 2. State/Central Scheme (25 points)
    where = ' '.join([text, *((scheme_data.get(field) or '').lower() for field in ('detailedDescription', 'implementingAgency'))])
    named_states = [name for name in STATES if has_word(where, name)]
    if state and state in named_states:
        score += 25
        matching_criteria.append(f"✓ State-specific scheme for {state.title()}")
    elif named_states:
        score -= 60  # The farmer cannot apply in another state
        missing_criteria.append(f"✗ Only for {named_states[0].title()}")
    elif 'central' in where or 'all states' in where or 'government of india' in where or 'national' in where:
        score += 25
        matching_criteria.append("✓ Central scheme (applicable nationwide)")

    # 3. Category Eligibility (20 points)
    open_to_all = has_word(eligibility, 'general category', 'all categories', 'general')
    if has_word(eligibility, 'scheduled caste', 'schedule caste', 'sc', 'scheduled tribe', 'schedule tribe', 'st') and not open_to_all:
        if category in ['sc', 'st', 'scheduled caste', 'scheduled tribe']:
            score += 20
            matching_criteria.append(f"✓ Category matches: {category.upper()}")
        else:
            score -= 25  # Strong penalty - scheme is ONLY for SC/ST
            missing_criteria.append("✗ Scheme requires SC/ST category")
    elif has_word(eligibility, 'obc', 'other backward') and not open_to_all:
        if category == 'obc':
            score += 20
            matching_criteria.append("✓ Category matches: OBC")
        else:
            score -= 10
            missing_criteria.append("✗ Scheme prefers OBC category")
    elif open_to_all:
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
        elif not income_limit_match:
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
        # Points cannot make up for a rule the farmer does not meet
        'eligible': not any(reason.startswith('✗') for reason in missing_criteria),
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
        if not scoring['eligible']:
            continue
        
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
