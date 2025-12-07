"""
Symptom Normalization Module
Uses Gemini LLM to convert natural language observations to standardized keywords
"""

import os
from google import genai
from dotenv import load_dotenv
import json

# Load environment variables
load_dotenv()

class SymptomNormalizer:
    """
    Converts farmer's natural language observations into standardized medical keywords
    Supports multiple languages and colloquial terms
    """
    
    def __init__(self):
        api_key = os.getenv('GEMINI_API_KEY')
        if not api_key or api_key == 'your_gemini_api_key_here':
            print("⚠️  WARNING: Gemini API key not configured. Using fallback keyword matching.")
            self.client = None
        else:
            self.client = genai.Client(api_key=api_key)
        
        # Fallback keyword mappings for offline mode
        self.keyword_mappings = self._build_fallback_mappings()
    
    def normalize_observations(self, observations, animal_type="poultry"):
        """
        Normalize a list of observations using Gemini LLM
        
        Args:
            observations (list): Raw farmer observations in natural language
            animal_type (str): "poultry" or "pig"
            
        Returns:
            list: Standardized medical keywords
        """
        if not observations or len(observations) == 0:
            print(f"📝 SYMPTOM NORMALIZATION: No observations to normalize")
            return []
        
        print(f"\n{'='*80}")
        print(f"🔄 SYMPTOM NORMALIZATION START")
        print(f"{'='*80}")
        print(f"📥 Input: {len(observations)} raw observations")
        for i, obs in enumerate(observations, 1):
            print(f"   {i}. {obs}")
        print(f"🐔 Animal type: {animal_type}")
        
        # Try LLM normalization first
        if self.client:
            try:
                print(f"\n🤖 Attempting Gemini LLM normalization...")
                result = self._normalize_with_llm(observations, animal_type)
                print(f"✅ LLM normalization successful!")
                return result
            except Exception as e:
                print(f"❌ LLM normalization failed: {e}")
                print(f"⚠️  Falling back to keyword matching...")
        else:
            print(f"⚠️  Gemini API not configured. Using fallback keyword matching...")
        
        # Fallback to keyword matching
        result = self._normalize_with_fallback(observations)
        print(f"\n✅ Fallback normalization complete")
        return result
    
    def _normalize_with_llm(self, observations, animal_type):
        """Use Gemini to normalize symptoms"""
        
        print(f"\n📋 Building Gemini prompt...")
        # Construct the prompt
        prompt = self._build_normalization_prompt(observations, animal_type)
        print(f"✅ Prompt constructed ({len(prompt)} chars)")
        
        # Call Gemini API
        print(f"\n🌐 Calling Gemini API...")
        print(f"   Model: gemini-2.0-flash-exp")
        print(f"   Input observations: {len(observations)}")
        
        response = self.client.models.generate_content(
            model="gemini-2.0-flash-exp",
            contents=prompt
        )
        
        print(f"✅ Gemini API response received ({len(response.text)} chars)")
        print(f"📄 Raw response preview: {response.text[:200]}...")
        
        # Parse response
        print(f"\n🔍 Parsing LLM response...")
        normalized = self._parse_llm_response(response.text)
        
        print(f"✅ Parsing successful!")
        print(f"📊 LLM normalized {len(observations)} observations → {len(normalized)} keywords:")
        for i, keyword in enumerate(normalized, 1):
            print(f"   {i}. {keyword}")
        print(f"{'='*80}")
        
        return normalized
    
    def _build_normalization_prompt(self, observations, animal_type):
        """Build the prompt for Gemini"""
        
        # Define standardized keywords for each animal type
        if animal_type == "poultry":
            standard_keywords = """
POULTRY STANDARD KEYWORDS (Match ANY variation including Hindi):

COMB/HEAD SYMPTOMS:
- blue comb, purple comb, cyanosis comb, नीली कंघी, नीली कंघी, बैंगनी कंघी
- swollen head, swollen face, swollen sinuses, सूजा हुआ सिर, सूजी हुई गर्दन
- pale comb, anemia, white comb, सफेद कंघी

BLEEDING/HEMORRHAGE:
- bleeding shanks, bleeding legs, hemorrhage, खून, खूनी निर्वहन, खून बहना

NEUROLOGICAL:
- twisted neck, star gazing, torticollis, टेढ़ी गर्दन, ऊपर की ओर देखना
- tremors, shaking, convulsions, seizures, कंपकंपी, थरथराहट, झटके
- circling, walking in circles, disoriented, घूमना, हिलना डुलना

DROPPINGS/GI:
- greenish diarrhea, green watery feces, green droppings, हरा मल, हरी बीट, हरा दस्त
- bloody diarrhea, red feces, orange feces, blood in droppings, खूनी दस्त, लाल मल, लाल बीट, लाल तट्टी
- brown diarrhea, chocolate colored poop, dark brown feces, भूरा मल, भूरी बीट

EYE/RESPIRATORY:
- foamy eyes, eye discharge, eye foam, conjunctivitis, झागदार आंख, आंख से स्राव
- nasal discharge, runny nose, sneezing, coryza, नाक बहना, नाक से पानी
- gasping, mouth breathing, respiratory distress, coughing, हांफना, खुली मुंह, सांस लेने में दिक्कत, खांसी
- rales, rattling sounds, gurgling, noisy breathing, घरघराहट, घरघर की आवाज

WINGS/MOVEMENT:
- drooping wings, wing paralysis, पंख लटकना, पंख न उठना
- lameness, limping, leg problems, unable to walk, लंगड़ापन, लंगड़ा, लड़खड़ाना

EGGS (FOR HENS):
- soft shell eggs, thin shell eggs, shell-less eggs, नरम खोल, पतला खोल, खोल नहीं
- deformed eggs, abnormal eggs, misshapen eggs, विकृत अंडे, अजीब अंडे
- reduced egg production, egg drop, fewer eggs, अंडे कम, अंडे नहीं, अंडे देना बंद

GENERAL SIGNS:
- lethargy, weakness, depression, inactive, कमजोरी, सुस्त, निष्क्रिय, कमजोर
- loss of appetite, not eating, anorexia, भूख नहीं, नहीं खा रहे, भोजन नहीं खा रहा
- ruffled feathers, fluffed up, unkempt appearance, खिंचे हुए पंख, फूले हुए पंख
- huddling, clustering, piling up, भीड़, ढेर, एक साथ बैठना
- sudden death, acute mortality, अचानक मृत्यु, तुरंत मर गए
"""
        else:  # pig
            standard_keywords = """
PIG STANDARD KEYWORDS (Match ANY variation including Hindi):

SKIN SYMPTOMS:
- red skin, purple skin, skin discoloration, erythema, लाल त्वचा, बैंगनी त्वचा, त्वचा का रंग बदलना
- purple ears, blue ears, ear cyanosis, ear discoloration, बैंगनी कान, नीले कान, कान का रंग बदलना
- red belly, purple abdomen, ventral hemorrhage, लाल पेट, बैंगनी पेट, पेट लाल होना

BLEEDING/HEMORRHAGE:
- bleeding, hemorrhage, blood spots, petechiae, खून, खून बहना, खून की बूंदें

GASTROINTESTINAL:
- bloody diarrhea, hemorrhagic diarrhea, blood in feces, खूनी दस्त, खून के साथ दस्त
- vomiting, emesis, throwing up, उल्टी, उल्टी आना, पेट खाली करना
- constipation, hard feces, difficulty defecating, कब्ज, कड़ा मल, कठोर मल
- diarrhea, loose stools, watery feces, दस्त, पतला मल, पानी वाला मल

NEUROLOGICAL:
- tremors, shaking, muscle tremors, convulsions, shivering, कंपकंपी, झटके, थरथराहट
- wobbly, uncoordinated, ataxia, incoordination, drunk walk, लड़खड़ाना, असंतुलित, डगमगाना

LAMENESS/FEET:
- lameness, limping, leg problems, unable to walk, लंगड़ापन, लंगड़ा, पैर में समस्या
- foot pain, hoof pain, sore feet, पैर दर्द, खुर दर्द, पैर दर्द
- blisters, vesicles, lesions, sores, छाले, घाव, सूजन

MOUTH/ORAL:
- blisters on snout, mouth blisters, oral lesions, थूथन पर छाले, मुंह में छाले
- blisters on hooves, foot lesions, hoof lesions, खुर पर छाले, पैर पर घाव
- drooling, excessive saliva, salivation, foaming at mouth, लार, लार टपकना, झाग
- smacking lips, lip smacking, mouth movements, चप चप, मुंह की हरकतें

RESPIRATORY:
- rapid breathing, labored breathing, respiratory distress, thumping, तेज सांस, मुश्किल से सांस, थपथपाहट
- coughing, persistent cough, खांसी, लगातार खांसी

REPRODUCTIVE:
- abortion, miscarriage, pregnancy loss, गर्भपात, प्रजनन नुकसान, गर्भ खोना
- weak piglets, small piglets, runts, कमजोर बच्चे, छोटे बच्चे
- stillborn, dead piglets at birth, मृत जन्म, जन्म पर मृत

EYE:
- eye discharge, gummed up eyes, sticky discharge from eyes, आंख से स्राव, आंख बंद

GENERAL SIGNS:
- loss of appetite, not eating, anorexia, feed refusal, भूख नहीं, नहीं खा रहे, भोजन नहीं
- lethargy, weakness, depression, listless, कमजोरी, सुस्त, निष्क्रिय, निस्तेज
- huddling, piling, clustering together, भीड़, ढेर, एक साथ बैठना
- sudden death, acute mortality, अचानक मृत्यु, अचानक मरना
"""
        
        prompt = f"""You are a veterinary expert analyzing farmer observations for {animal_type}.

🎯 TASK: Convert farmer observations (may include Hindi, English, colloquial terms, misspellings) into STANDARDIZED MEDICAL KEYWORDS.

{standard_keywords}

⚠️  CRITICAL RULES:
1. HINDI OBSERVATIONS: If input contains Hindi words like लाल, खून, खांसी, कमजोर, etc., you MUST match them to the standard keywords
2. Extract ONLY keywords that appear in the standard list above
3. Match the EXACT phrasing from the standard list (case-insensitive)
4. Ignore observations that don't match any standard keyword
5. If multiple standard keywords apply, include ALL of them
6. Return ONLY a JSON array of strings, nothing else
7. Do NOT invent keywords not in the list

📝 EXAMPLES:
Input: ["red poop", "लाल तट्टी", "blood in waste"]
Output: ["bloody diarrhea", "red feces"]

Input: ["neck twisted like looking at sky", "can't walk straight", "गर्दन टेढ़ी"]
Output: ["twisted neck", "star gazing"]

Input: ["कमजोर हैं", "भूख नहीं", "बहुत कमजोर हैं"]
Output: ["lethargy", "loss of appetite", "weakness"]

Input: ["खांसी बहुत तेज है", "सांस लेने में दिक्कत"]
Output: ["coughing", "respiratory distress"]

🔄 NOW PROCESS THESE OBSERVATIONS:
{json.dumps(observations, ensure_ascii=False)}

Return ONLY the JSON array with NO explanation:"""
        
        return prompt
    
    def _parse_llm_response(self, response_text):
        """Parse the LLM response to extract keywords"""
        try:
            # Remove markdown code blocks if present
            clean_text = response_text.strip()
            if clean_text.startswith("```json"):
                clean_text = clean_text[7:]
            if clean_text.startswith("```"):
                clean_text = clean_text[3:]
            if clean_text.endswith("```"):
                clean_text = clean_text[:-3]
            
            clean_text = clean_text.strip()
            
            # Parse JSON
            keywords = json.loads(clean_text)
            
            if isinstance(keywords, list):
                return [k.lower().strip() for k in keywords if k]
            else:
                return []
                
        except json.JSONDecodeError as e:
            print(f"⚠️  JSON parsing failed: {e}")
            print(f"Raw response: {response_text}")
            # Fallback: extract quoted strings
            import re
            matches = re.findall(r'"([^"]+)"', response_text)
            return [m.lower().strip() for m in matches]
    
    def _normalize_with_fallback(self, observations):
        """Fallback keyword matching when LLM is unavailable"""
        normalized = []
        
        for obs in observations:
            obs_lower = obs.lower().strip()
            
            # Check against all known mappings
            for standard_keyword, variations in self.keyword_mappings.items():
                for variation in variations:
                    if variation in obs_lower:
                        normalized.append(standard_keyword)
                        break
        
        # Remove duplicates while preserving order
        seen = set()
        result = []
        for keyword in normalized:
            if keyword not in seen:
                seen.add(keyword)
                result.append(keyword)
        
        return result
    
    def _build_fallback_mappings(self):
        """Build fallback keyword mappings for offline mode"""
        return {
            # Poultry - Color changes
            "blue comb": ["blue comb", "purple comb", "नीली कंघी", "nili kanghi", "violet comb"],
            "swollen head": ["swollen head", "सूजा हुआ सिर", "sooja hua sir", "big head", "puffy head"],
            "bleeding shanks": ["bleeding", "खून", "khoon", "blood on legs", "red legs"],
            
            # Poultry - Nervous signs
            "twisted neck": ["twisted neck", "टेढ़ी गर्दन", "tedhi gardan", "neck twist", "star gazing", "looking up"],
            "tremors": ["tremors", "कंपकंपी", "kampkampi", "shaking", "shivering", "trembling"],
            "circling": ["circling", "घूमना", "ghumna", "walking circles", "spinning"],
            
            # Poultry - Diarrhea
            "greenish diarrhea": ["green", "हरा", "hara", "greenish", "green poop", "green waste"],
            "bloody diarrhea": ["bloody", "blood", "red", "खूनी", "khooni", "laal", "लाल", "orange", "red poop", "red tatti", "laal tatti", "blood in waste"],
            "brown diarrhea": ["brown", "भूरा", "bhoora", "chocolate", "चॉकलेट", "chocolate colored", "dark brown", "brown poop"],
            
            # Poultry - Respiratory
            "foamy eyes": ["foamy eyes", "झागदार आंखें", "foam eyes", "eye foam", "आंख में झाग"],
            "nasal discharge": ["nasal", "nose", "नाक", "naak", "runny nose", "snot"],
            "gasping": ["gasping", "हांफना", "haafna", "mouth breathing", "open mouth"],
            "respiratory distress": ["respiratory distress", "breathing problem", "difficulty breathing", "सांस लेने में दिक्कत"],
            "coughing": ["coughing", "खांसी", "khaansi", "cough", "noisy breathing", "noisy_coughing"],
            "rattling sounds": ["rattling", "gurgling", "घरघराहट", "ghargharahat", "rales"],
            
            # Poultry - Eggs
            "soft shell eggs": ["soft shell", "नरम खोल", "naram khol", "thin shell", "no shell"],
            "deformed eggs": ["deformed", "विकृत", "vikrit", "abnormal", "weird eggs", "strange eggs"],
            
            # Poultry - General
            "lethargy": ["lethargic", "weak", "कमजोर", "kamzor", "tired", "सुस्त", "sust", "inactive"],
            "loss of appetite": ["not eating", "नहीं खा रहा", "nahin kha raha", "no appetite", "भूख नहीं", "bhook nahin", "refusing food", "won't eat", "feed refusal"],
            
            # Pig - Skin
            "red skin": ["red skin", "लाल त्वचा", "laal twacha", "purple skin", "बैंगनी", "baingani"],
            "purple ears": ["purple ears", "blue ears", "बैंगनी कान", "baingani kaan", "नीले कान"],
            "red belly": ["red belly", "लाल पेट", "laal pet", "purple belly", "purple abdomen"],
            
            # Pig - GI
            "bloody diarrhea": ["bloody", "blood", "खूनी", "khooni", "red", "लाल", "laal", "red poop", "laal potty", "blood in stool"],
            "vomiting": ["vomiting", "उल्टी", "ulti", "throwing up", "vomit"],
            "constipation": ["constipation", "कब्ज", "kabz", "hard stool", "can't poop", "hard pellets", "hard feces"],
            "diarrhea": ["diarrhea", "दस्त", "dast", "loose", "watery", "पतला", "patla", "watery feces", "loose stool", "loose stools", "yellowish diarrhea", "yellow poop"],
            
            # Pig - Eye symptoms
            "eye discharge": ["eye discharge", "gummed up eyes", "sticky discharge from eyes", "eye problem", "आंख में चिपचिपा"],
            
            # Pig - Nervous
            "tremors": ["tremors", "कंपकंपी", "kampkampi", "kampan", "shaking", "shivering", "shiver"],
            "wobbly": ["wobbly", "लड़खड़ाना", "ladkhadana", "uncoordinated", "can't walk straight", "drunk walk", "ataxia"],
            
            # Pig - Lameness
            "lameness": ["lame", "limping", "लंगड़ा", "langda", "लड़खड़ा", "ladkhadha", "can't walk"],
            "foot pain": ["foot pain", "पैर दर्द", "pair dard", "sore feet", "hoof pain"],
            "blisters": ["blisters", "छाले", "chhaale", "sores", "lesions", "घाव", "ghaav"],
            
            # Pig - Mouth
            "drooling": ["drooling", "लार", "laar", "saliva", "foaming", "झाग", "jhaag"],
            "smacking lips": ["smacking", "चप चप", "chap chap", "lip smacking"],
            
            # Pig - Reproductive
            "abortion": ["abortion", "गर्भपात", "garbhpat", "miscarriage", "lost pregnancy"],
            "weak piglets": ["weak piglets", "कमजोर बच्चे", "kamzor bachche", "small piglets", "runts"],
            "stillborn": ["stillborn", "मृत जन्म", "mrit janm", "dead at birth", "जन्म के समय मृत"],
            
            # Pig - Respiratory
            "rapid breathing": ["rapid breathing", "तेज सांस", "tez saans", "fast breathing", "labored breathing", "thumping"],
            "coughing": ["coughing", "खांसी", "khaansi", "cough", "खांस"],
            
            # Common
            "sudden death": ["sudden death", "अचानक मृत्यु", "achanak mrityu", "found dead", "died suddenly"]
        }


# Singleton instance
_normalizer_instance = None

def get_normalizer():
    """Get or create the symptom normalizer instance"""
    global _normalizer_instance
    if _normalizer_instance is None:
        _normalizer_instance = SymptomNormalizer()
    return _normalizer_instance