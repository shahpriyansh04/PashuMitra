"""
PRISM-Vet Disease Knowledge Base
Veterinary-validated parameter matrix for 8 common livestock diseases
UPDATED: Expanded symptoms, removed unnecessary fields
"""

# Disease definitions with weighted scoring rules
DISEASE_RULES = {
    # ============= POULTRY DISEASES =============
    "avian_influenza": {
        "name": "Avian Influenza (Bird Flu)",
        "animal_type": "poultry",
        "rules": {
            # CRITICAL - EXTREME mortality is AI signature (NOT seen in Newcastle/CRD)
            "mortality_extreme": {"threshold": 90, "operator": ">=", "weight": 12.0},  # INCREASED: AI-specific
            "mortality_very_high": {"threshold": 75, "operator": ">=", "weight": 10.0},  # INCREASED: 75%+ is AI
            "mortality_very_high_escalation": {"threshold": 50, "operator": ">=", "weight": 8.0},  # INCREASED: Rapid escalation
            "mortality_sudden": {"threshold": 1, "operator": ">=", "weight": 5.0},  # INCREASED
            
            # HIGH indicators - Hallmark hemorrhagic symptoms
            "morbidity_cyanosis": {
                "keywords": [
                    "blue comb", "purple comb", "cyanosis comb", "purple comb",
                    "swollen head", "swollen face", "head edema", "facial edema",
                    "bleeding shanks", "bleeding legs", "hemorrhage", "blood loss",
                    "nili kanghi", "baingni kanghi", "nili gardan", "sira pada lagana",
                    "swell", "tumor", "inflammatory",
                    "blue head", "purple head", "darkened comb",
                    "hemmorhage", "hemorrhagic", "bloody",
                    "skin hemorrhage", "subcutaneous hemorrhage"
                ], 
                "weight": 6.0  # INCREASED: Cyanosis is AI signature
            },
            "water_flow_drop": {"threshold": 50, "operator": ">=", "weight": 5.0},  # INCREASED: Critical water drop
            "respiratory_sounds": {"level": "high", "weight": 3.0},  # INCREASED
            
            # MODERATE indicators
            "activity_level": {"threshold": 30, "operator": "<=", "weight": 2.5},  # INCREASED
            "morbidity_depression": {
                "keywords": [
                    "lethargy", "weakness", "depression", "inactive", "listless", "quiet",
                    "dull", "sluggish", "lethargic", "torpid", "drowsy", "apathetic",
                    "sust", "niskrya", "kamzor", "kamzori", "sustahat",
                    "not moving", "immobile", "unresponsive", "lack of movement",
                    "huddled", "huddle", "hunched", "crouched", "tucked",
                    "sullen", "depressed", "low morale", "moribund"
                ],
                "weight": 2.5  # INCREASED
            },
            "egg_production_drop": {"threshold": 50, "operator": "<=", "weight": 2.0},  # INCREASED
            "huddling_detected": {"value": True, "weight": 1.5},  # INCREASED
            "morbidity_ruffled": {
                "keywords": [
                    "ruffled feathers", "fluffed up", "unkempt appearance", "feather fluffing",
                    "puffed", "puffed up", "bristled", "feathers up",
                    "feathers raised", "feather erection", "piloerection",
                    "dissheveled", "unkempt", "rough feathers",
                    "bad coat", "poor condition", "rundown"
                ],
                "weight": 1.5  # INCREASED
            }

        },
        "max_score": 58.0  # INCREASED: More room for high scoring
    },
    
    "newcastle_disease": {
        "name": "Newcastle Disease (Ranikhet)",
        "animal_type": "poultry",
        "rules": {
            # CRITICAL - HIGH mortality (50-90%)
            "mortality_very_high": {"threshold": 70, "operator": ">=", "weight": 8.0},
            "mortality_high": {"threshold": 50, "operator": ">=", "weight": 6.0},
            
            # HALLMARK - Nervous signs
            "morbidity_nervous": {
                "keywords": [
                    "twisted neck", "star gazing", "torticollis", "gardan tedhi", "uppar dekh rahe hain",
                    "tremors", "shaking", "convulsions", "seizures", "kampkampi", "tharathrahat", "jhatke",
                    "circling", "walking in circles", "disoriented", "ghumna", "hilna dulna", "disha kho jana",
                    "drooping wings", "wing paralysis", "paralyzed wings", "pankh latakna",
                    "paresis", "paralysis", "unable to walk", "fallen over", "down",
                    "wobbly", "unsteady", "loss of balance", "ataxia",
                    "head tilt", "head twisting", "neck bent", "stiff neck",
                    "involuntary movements", "jerking movements", "muscle spasm"
                ], 
                "weight": 5.0
            },
            "morbidity_diarrhea": {
                "keywords": [
                    "greenish diarrhea", "green watery feces", "green droppings", "green diarrhea", "hara potty",
                    "hara dast", "hari beet", "hara nirvahan", "hara mal",
                    "watery diarrhea", "loose motion", "watery droppings", "watery feces",
                    "loose stool", "runny stool", "diarrhea", "diarrhoea",
                    "patla dast", "taral dast", "pani jasa mal",
                    "greenish", "green colored", "green tinted", "yellowish green"
                ],
                "weight": 3.5
            },
            
            # HIGH indicators
            "respiratory_sounds": {"level": "high", "weight": 2.5},
            "activity_erratic": {"pattern": "erratic", "weight": 2.5},
            "morbidity_respiratory": {
                "keywords": [
                    "gasping", "mouth breathing", "respiratory distress", "coughing", "noisy breathing",
                    "hanfna", "khuli munh", "saans lene me dikkat", "khansi",
                    "labored breathing", "difficult breathing", "dyspnea", "snoring",
                    "wheeze", "wheezing", "rales", "gurgling",
                    "abnormal respiration", "rapid breathing", "tachypnea",
                    "wet cough", "rattling breath", "chest sounds"
                ],
                "weight": 2.0
            },
            
            # MODERATE indicators
            "egg_defects": {"detected": True, "weight": 2.0},
            "water_flow_drop": {"threshold": 20, "operator": ">=", "weight": 1.5},
            "huddling_detected": {"value": True, "weight": 1.0},
            "feed_intake_drop": {"threshold": 60, "operator": "<=", "weight": 1.0}
        },
        "max_score": 35.0
    },
    
    "chronic_respiratory_disease": {
        "name": "Chronic Respiratory Disease (CRD)",
        "animal_type": "poultry",
        "rules": {
            # CRITICAL - LOW mortality (<5%) + HUMIDITY TRIGGER
            "humidity_high": {"threshold": 70, "operator": ">=", "weight": 5.0},  # TRIGGER condition
            "mortality_low": {"threshold": 5, "operator": "<", "weight": 3.0},    # Must be LOW
            
            # HALLMARK - Respiratory symptoms
            "respiratory_sounds": {"level": "severe", "weight": 4.0},
            "morbidity_respiratory": {
                "keywords": [
                    "foamy eyes", "eye discharge", "eye foam", "conjunctivitis", "eye tearing",
                    "nasal discharge", "runny nose", "sneezing", "coryza", "nasal flow",
                    "nak behna", "nak se pani", "chheenk",
                    "swollen sinuses", "swollen face", "sinus infection", "facial swelling",
                    "rales", "rattling sounds", "gurgling", "crackling", "rale sounds",
                    "respiratory distress", "coughing", "noisy breathing", "abnormal sounds",
                    "khansi", "ghargarahat", "saans lene me kathinai",
                    "sneezing sounds", "wheezing sounds", "respiratory sounds",
                    "wet cough", "moist cough", "productive cough"
                ], 
                "weight": 4.0
            },
            
            # HIGH indicators - Chronic nature
            "morbidity_chronic": {
                "keywords": [
                    "weight loss", "poor growth", "stunted", "wasting", "poor condition",
                    "fail to thrive", "stunting", "slow growth", "small",
                    "thin", "emaciated", "scrawny", "skeletal",
                    "underweight", "underdeveloped", "runted"
                ],
                "weight": 2.5
            },
            "activity_level": {"threshold": 50, "operator": "<=", "weight": 2.0},
            
            # MODERATE indicators
            "feed_intake_gradual_drop": {"threshold": 70, "operator": "<=", "weight": 1.5},
            "egg_production_drop": {"threshold": 70, "operator": "<=", "weight": 1.0}
        },
        "max_score": 23.0
    },
    
    "coccidiosis": {
        "name": "Coccidiosis",
        "animal_type": "poultry",
        "rules": {
            # CRITICAL - MEDIUM mortality (10-20%) + HUMIDITY TRIGGER
            "humidity_high": {"threshold": 70, "operator": ">=", "weight": 5.0},  # TRIGGER condition
            "mortality_medium": {"threshold": 10, "operator": ">=", "weight": 4.0},
            "mortality_range": {"threshold": 20, "operator": "<=", "weight": 2.0},  # Should be 10-20%
            
            # HALLMARK - Bloody diarrhea
            "morbidity_bloody_feces": {
                "keywords": [
                    "bloody diarrhea", "red feces", "orange feces", "blood in droppings",
                    "hemorrhagic diarrhea", "blood in waste", "khuni dast", "khun", "lal mal", "khuni beet",
                    "brown diarrhea", "chocolate colored poop", "dark brown feces", "chocolate droppings",
                    "bura mal", "buri beet", "bura dast",
                    "fecal blood", "bloody stool", "blood streaked", "streaked with blood",
                    "hematuric", "hemorrhagic", "mucoid bloody", "blood-tinged",
                    "orange discharge", "rust colored", "reddish", "dark red"
                ], 
                "weight": 5.0
            },
            "morbidity_anemia": {
                "keywords": [
                    "pale comb", "anemia", "white comb", "pale skin", "pale appearance",
                    "safed kanghi", "pili kanghi", "kamzor", "safed",
                    "pallor", "paleness", "blanching", "bloodless",
                    "mucous membrane pale", "pale mucous", "pale gums",
                    "weak appearance", "depleted", "exsanguinated"
                ],
                "weight": 3.0
            },
            
            # HIGH indicators
            "activity_level": {"threshold": 20, "operator": "<=", "weight": 2.5},
            "morbidity_posture": {
                "keywords": [
                    "hunched", "droopy", "standing still", "motionless", "stillness",
                    "corner huddling", "in corner", "corner sitting", "withdrawn",
                    "sternal recumbency", "recumbent", "unable to stand", "down",
                    "puffed up", "puffed", "fluffed", "ruffled",
                    "drooping posture", "depressed stance", "low body position"
                ],
                "weight": 2.0
            },
            "feed_intake_drop": {"threshold": 40, "operator": "<=", "weight": 1.5},
            
            # MODERATE indicators
            "huddling_detected": {"value": True, "weight": 1.5},
            "egg_production_drop": {"threshold": 60, "operator": "<=", "weight": 1.0}
        },
        "max_score": 27.5
    },
    
    # ============= PIG DISEASES =============
    "african_swine_fever": {
        "name": "African Swine Fever (ASF)",
        "animal_type": "pig",
        "rules": {
            # CRITICAL - EXTREME mortality (90-100%)
            "mortality_extreme": {"threshold": 90, "operator": ">=", "weight": 10.0},
            "mortality_very_high": {"threshold": 80, "operator": ">=", "weight": 8.0},
            
            # HALLMARK - Skin discoloration + hemorrhage
            "morbidity_skin_discoloration": {
                "keywords": [
                    "red skin", "purple skin", "skin discoloration", "erythema",
                    "purple ears", "blue ears", "ear cyanosis", "ear discoloration",
                    "red belly", "purple abdomen", "ventral hemorrhage"
                ], 
                "weight": 5.0
            },
            "morbidity_hemorrhage": {
                "keywords": [
                    "bloody diarrhea", "hemorrhagic diarrhea", "blood in feces",
                    "vomiting", "emesis", "throwing up",
                    "bleeding", "hemorrhage", "blood spots", "petechiae"
                ], 
                "weight": 4.0
            },
            "morbidity_severe": {
                "keywords": [
                    "sudden death", "acute mortality", "found dead", 
                    "high fever", "fever", "hot to touch",
                    "not eating", "won't eat", "refusing food", "loss of appetite", "anorexia"
                ],
                "weight": 3.5
            },
            
            # HIGH indicators
            "water_flow_drop": {"threshold": 70, "operator": ">=", "weight": 3.0},
            "activity_level": {"threshold": 10, "operator": "<=", "weight": 2.5},
            "huddling_detected": {"value": True, "weight": 2.0},
            "morbidity_general": {
                "keywords": ["lethargy", "weakness", "depression", "listless", "recumbent", "diarrhea", "watery feces", "loose stool"],
                "weight": 2.0
            }
        },
        "max_score": 40.0
    },
    
    "classical_swine_fever": {
        "name": "Classical Swine Fever (CSF)",
        "animal_type": "pig",
        "rules": {
            # CRITICAL - HIGH mortality (30-70%)
            "mortality_very_high": {"threshold": 60, "operator": ">=", "weight": 7.0},
            "mortality_high": {"threshold": 30, "operator": ">=", "weight": 5.0},
            
            # HALLMARK - NERVOUS signs (key differentiator from ASF)
            "morbidity_nervous": {
                "keywords": [
                    "tremors", "shaking", "muscle tremors", "convulsions", "shivering",
                    "wobbly", "uncoordinated", "ataxia", "incoordination", "drunk walk",
                    "kampan", "kampkampi"  # Hindi: shivering/trembling
                ], 
                "weight": 6.0  # High weight - this is THE differentiator
            },
            "morbidity_fever": {
                "keywords": ["fever", "high temperature", "hot to touch", "pyrexia"],
                "weight": 3.5
            },
            "morbidity_skin_discoloration": {
                "keywords": ["purple skin", "purple ears", "blue ears", "skin hemorrhage"],
                "weight": 3.0
            },
            
            # HIGH indicators
            "morbidity_gi_mixed": {
                "keywords": [
                    "constipation", "hard feces", "hard pellets",
                    "diarrhea", "watery feces", "yellowish diarrhea"
                ],
                "weight": 2.5
            },
            "water_flow_drop": {"threshold": 50, "operator": ">=", "weight": 2.0},
            "morbidity_eye": {
                "keywords": ["eye discharge", "gummed up eyes", "sticky discharge from eyes", "conjunctivitis"],
                "weight": 2.0
            },
            "activity_level": {"threshold": 30, "operator": "<=", "weight": 1.5},
            
            # MODERATE indicators
            "respiratory_sounds": {"level": "moderate", "weight": 1.5},
            "huddling_detected": {"value": True, "weight": 1.5}
        },
        "max_score": 35.5
    },
    
    "foot_and_mouth_disease": {
        "name": "Foot and Mouth Disease (FMD)",
        "animal_type": "pig",
        "rules": {
            # CRITICAL - LOW mortality (<5%)
            "mortality_low": {"threshold": 5, "operator": "<", "weight": 4.0},  # Must be LOW
            
            # HALLMARK - Blisters + Lameness
            "morbidity_blisters": {
                "keywords": [
                    "blisters", "vesicles", "lesions", "sores",
                    "blisters on snout", "mouth blisters", "oral lesions",
                    "blisters on hooves", "foot lesions", "hoof lesions"
                ], 
                "weight": 6.0
            },
            "morbidity_lameness": {
                "keywords": [
                    "lameness", "limping", "leg problems", "unable to walk",
                    "foot pain", "hoof pain", "sore feet",
                    "reluctant to move", "won't stand"
                ], 
                "weight": 5.0
            },
            "morbidity_drooling": {
                "keywords": [
                    "drooling", "excessive saliva", "salivation",
                    "foaming at mouth", "smacking lips", "lip smacking"
                ], 
                "weight": 4.0
            },
            
            # HIGH indicators
            "audio_smacking": {"detected": True, "weight": 3.0},
            "activity_level": {"threshold": 15, "operator": "<=", "weight": 2.5},
            "morbidity_fever": {
                "keywords": ["fever", "high temperature", "hot"],
                "weight": 2.0
            },
            "feed_intake_drop": {"threshold": 50, "operator": "<=", "weight": 2.0},
            
            # MODERATE indicators
            "water_flow_drop": {"threshold": 40, "operator": ">=", "weight": 1.5}
        },
        "max_score": 30.0
    },
    
    "prrs": {
        "name": "PRRS (Blue Ear Disease)",
        "animal_type": "pig",
        "rules": {
            # CRITICAL - MODERATE mortality (10-15%)
            "mortality_moderate": {"threshold": 10, "operator": ">=", "weight": 5.0},
            "mortality_range": {"threshold": 15, "operator": "<=", "weight": 2.0},  # Should be 10-15%
            
            # HALLMARK - Blue ears + Reproductive issues
            "morbidity_ear_discoloration": {
                "keywords": ["blue ears", "purple ears", "ear discoloration", "ear cyanosis", "purplish-blue", "bluish"],
                "weight": 5.0
            },
            "morbidity_reproductive": {
                "keywords": [
                    "abortion", "miscarriage", "pregnancy loss",
                    "weak piglets", "small piglets", "runts",
                    "stillborn", "dead piglets at birth"
                ], 
                "weight": 4.5
            },
            "audio_thumping": {"detected": True, "weight": 4.0},
            
            # HIGH indicators
            "morbidity_respiratory": {
                "keywords": [
                    "rapid breathing", "labored breathing", "respiratory distress",
                    "thumping", "abdominal breathing", "difficulty breathing",
                    "coughing", "persistent cough"
                ], 
                "weight": 3.0
            },
            "morbidity_fever": {
                "keywords": ["fever", "high temperature", "anorexia"],
                "weight": 2.0
            },
            "activity_level": {"threshold": 40, "operator": "<=", "weight": 2.0},
            
            # MODERATE indicators
            "feed_intake_drop": {"threshold": 60, "operator": "<=", "weight": 1.5},
            "water_flow_drop": {"threshold": 30, "operator": ">=", "weight": 1.0}
        },
        "max_score": 30.0
    }
}


# Input field mappings and validation
INPUT_SCHEMA = {
    "required_fields": [
        "animal_type",  # "poultry" or "pig"
        "timestamp",
        "iot_sensors",
        "manual_logs"
    ],
    "optional_fields": [
        "cctv_analysis",
        "farm_id",
        "shed_id"
    ]
}

# Reference ranges for normalization
REFERENCE_RANGES = {
    "poultry": {
        "temperature": {"optimal": [18, 24], "unit": "°C"},
        "humidity": {"optimal": [50, 70], "unit": "%"},
        "activity_baseline": 70  # Average activity score for healthy birds
    },
    "pig": {
        "temperature": {"optimal": [18, 22], "unit": "°C"},
        "humidity": {"optimal": [50, 70], "unit": "%"},
        "activity_baseline": 65  # Average activity score for healthy pigs
    }
}