import json
from typing import Dict, List, Optional

import requests
from langchain_core.messages import HumanMessage, SystemMessage
from pydantic import BaseModel, Field

from config import Config
from llm import call_llm
from scrape_disease_data import get_month_number, scrape_disease_data

# Pydantic models for structured output
class DiseaseRoadmap(BaseModel):
    disease_name: str = Field(description="Name of the disease")
    vaccine_name: str = Field(description="Name of the vaccine or 'Not Available' if NA")
    brief: str = Field(description="One line brief about the disease prevention strategy")
    week1: List[str] = Field(description="Two action items for week 1, each maximum 1 line")
    week2: List[str] = Field(description="Two action items for week 2, each maximum 1 line")
    week3: List[str] = Field(description="Two action items for week 3, each maximum 1 line")
    week4: List[str] = Field(description="Two action items for week 4, each maximum 1 line")

class VaccineRoadmapOutput(BaseModel):
    vaccine_roadmap: List[DiseaseRoadmap] = Field(description="List of disease prevention roadmaps")

# Comprehensive dictionary of pig diseases with vaccines
pig_diseases = {
    "African Swine Fever": "NA",
    "Classical Swine fever": "Raksha Class",
    "Foot and mouth disease": "Raksha Ovac Trivalent",
    "Mycoplasmosis": "RespiSure One",
    "Haemorrhagic septicaemia": "Raksha HS",
    "Anthrax": "Raksha Anthrax",
    "Trypanosomiasis": "NA",
    "Swine Influenza": "FluSure XP",
    "Porcine Reproductive and Respiratory Syndrome (PRRS)": "Ingelvac PRRS MLV",
    "Porcine Epidemic Diarrhea (PED)": "Harrisvaccines PED",
    "Transmissible Gastroenteritis (TGE)": "Neoguard TGE",
    "Porcine Circovirus": "CircoFLEX",
    "Pseudorabies (Aujeszky's Disease)": "Auskipra PRV",
    "Swine Erysipelas": "Porcilis Ery+Parvo",
    "Swine Dysentery": "NA",
    "Atrophic Rhinitis": "Porcilis AR-T DF",
    "Porcine Parvovirus": "Parvo-SHIELD",
    "Actinobacillosis": "NA",
    "Salmonellosis": "Enterisol Salmonella T/C",
    "Colibacillosis": "Coliprotec F4/F18",
    "Streptococcosis": "Strepsuis",
    "Glasser's Disease": "Porcilis Glässer",
    "Mycoplasma Pneumonia": "Hyoresp",
    "Pleuropneumonia": "Coglapix",
    "Swine Vesicular Disease": "NA",
    "Trichinellosis": "NA",
    "Toxoplasmosis": "NA",
    "Cysticercosis": "NA"
}

# Comprehensive dictionary of poultry diseases with vaccines
poultry_diseases = {
    "Avian Influenza": "Nobilis Influenza H5N8",
    "Mycoplasmosis": "Nobilis MG 6/85",
    "Newcastle Disease": "Nobilis ND Clone 30",
    "Infectious Bronchitis": "Nobilis IB MA5",
    "Infectious Bursal Disease (Gumboro)": "Nobilis Gumboro 228E",
    "Marek's Disease": "Rispens CVI 988",
    "Fowl Pox": "Nobilis P 200",
    "Avian Encephalomyelitis": "Nobilis AE+POX",
    "Infectious Laryngotracheitis": "Nobilis ILT",
    "Egg Drop Syndrome": "Nobilis EDS",
    "Fowl Cholera (Pasteurellosis)": "Anivac PM-1",
    "Pullorum Disease": "NA",
    "Fowl Typhoid": "NA",
    "Salmonellosis": "AviPro Salmonella Duo",
    "Colibacillosis": "Poulvac E. coli",
    "Chronic Respiratory Disease (CRD)": "Vaxsafe MG",
    "Mycoplasma Gallisepticum": "Poulvac MG-Bac",
    "Mycoplasma Synoviae": "MS-H Vaccine",
    "Avian Coccidiosis": "Immucox",
    "Necrotic Enteritis": "NA",
    "Infectious Coryza": "Coryza-Vac",
    "Botulism": "NA",
    "Aspergillosis": "NA",
    "Candidiasis": "NA",
    "Histomoniasis (Blackhead Disease)": "NA",
    "Avian Reovirus Infection": "Nobilis REO Inac",
    "Chicken Anemia Virus": "Nobilis CAV P4",
    "Runting-Stunting Syndrome": "NA",
    "Lymphoid Leukosis": "NA",
    "Reticuloendotheliosis": "NA"
}

def get_farmer(farmer_id: str) -> Optional[Dict]:
    """Farmer profile from the Node backend, or None when there is no such farmer"""
    response = requests.get(f"{Config.NODEJS_API_BASE_URL}/farmer/get-by-id/{farmer_id}", timeout=10)
    if not response.ok:
        return None
    return response.json().get("data")


def get_farmer_context(farmer_id: str) -> Optional[Dict]:
    farmer = get_farmer(farmer_id)
    if not farmer:
        return None
    return {
        "current_farmer_state": farmer.get("location", {}).get("state", ""),
        "current_farmer_district": farmer.get("location", {}).get("district", ""),
        "current_farmer_farmtype": farmer.get("species", {}).get("species_type", ""),
    }


_live_forecasts: Dict = {}


def get_disease_data(state_name: str, month: str) -> Dict:
    """
    NADRES forecast of one state and month.

    Returns {"records": [...] or None, "source": text}. Read live from ICAR-NIVEDI;
    when that site cannot be reached, a saved copy is used if there is one.
    """
    month_number = get_month_number(month)
    key = (state_name.lower(), month_number)
    if key not in _live_forecasts:
        records = scrape_disease_data(state_name, month)
        if records:
            _live_forecasts[key] = records
    if key in _live_forecasts:
        return {"records": _live_forecasts[key], "source": "ICAR-NIVEDI, live", "saved_copy": False}

    saved = Config.FORECASTS_DIR / f"{state_name.lower().replace(' ', '_')}_{month_number}.json"
    if saved.exists():
        records = json.loads(saved.read_text(encoding="utf-8"))
        return {"records": records, "source": "ICAR-NIVEDI, saved copy from 2025", "saved_copy": True}
    return {"records": None, "source": "", "saved_copy": False}


def filter_diseases_by_farm_type(scraped_data, farmer_context):
    """
    Filter disease data based on farmer's farm type
    
    Args:
        scraped_data: List of disease records from scraping
        farmer_context: Farmer context object with farm type information
    
    Returns:
        list: Filtered disease records relevant to the farm type
    """
    if not scraped_data or not farmer_context:
        return []
    
    farm_type = farmer_context.get("current_farmer_farmtype", "").lower()
    
    # Convert disease dictionary keys to lowercase for comparison
    pig_diseases_lower = {disease.lower(): vaccine for disease, vaccine in pig_diseases.items()}
    poultry_diseases_lower = {disease.lower(): vaccine for disease, vaccine in poultry_diseases.items()}
    
    filtered_data = []
    
    for record in scraped_data:
        disease_name = record.get("disease_name", "").lower()
        
        # Filter based on farm type
        if farm_type in ("poultry", "both") and disease_name in poultry_diseases_lower:
            filtered_data.append(record)
        elif farm_type in ("pig", "both") and disease_name in pig_diseases_lower:
            filtered_data.append(record)
    
    return filtered_data


def get_predicted_diseases(filtered_data):
    """
    Extract unique disease names from filtered disease data
    
    Args:
        filtered_data: List of filtered disease records
    
    Returns:
        list: List of unique disease names
    """
    predicted_diseases = []
    
    for record in filtered_data:
        disease_name = record.get("disease_name", "")
        if disease_name and disease_name not in predicted_diseases:
            predicted_diseases.append(disease_name)
    
    return predicted_diseases

SYSTEM_PROMPT = """
You are an expert veterinarian specializing in pig and poultry disease prevention and vaccination protocols.

For each disease listed below, provide a 4-week preventive care schedule.

**IMPORTANT RULES:**
- Use ONLY the vaccine names provided in the disease-vaccine mapping below
- If vaccine is "NA", write "Not Available" in vaccine_name field
- Brief must be exactly 1 line - if vaccine available, state how vaccination helps; if not available, state "No vaccine available - implement strict biosecurity and monitoring protocols"
- Provide exactly 2 action items per week, each maximum 1 line
- Each week (week1, week2, week3, week4) should be an array of exactly 2 strings

**EXAMPLE 1 (With Vaccine):**
Disease: Classical Swine Fever
Vaccine: Raksha Class
Brief: Single dose vaccination provides 1 year protection against Classical Swine Fever outbreaks.
Week 1: ["Deworm all pigs using broad-spectrum anthelmintic", "Administer vitamin boost (ADE + Selenium + B-complex)"]
Week 2: ["Vaccinate all pigs with Raksha Class (single dose)", "Monitor for any adverse reactions post-vaccination"]
Week 3: ["Ensure proper nutrition with high-protein feed", "Check vaccination records and mark completion dates"]
Week 4: ["Conduct health monitoring and observe for any symptoms", "Maintain strict biosecurity measures at farm entry points"]

**EXAMPLE 2 (Without Vaccine):**
Disease: African Swine Fever
Vaccine: Not Available
Brief: No vaccine available - implement strict biosecurity and monitoring protocols to prevent outbreak.
Week 1: ["Implement strict quarantine for new or returning animals", "Disinfect all farm equipment and entry points daily"]
Week 2: ["Monitor pigs daily for fever, lethargy, or skin discoloration", "Restrict visitor access and enforce footbath usage"]
Week 3: ["Ensure proper waste disposal and carcass management protocols", "Train farm staff on ASF symptoms and reporting procedures"]
Week 4: ["Review and strengthen perimeter fencing and wild boar barriers", "Maintain detailed health records and report any suspicious cases"]

**Disease-Vaccine Mapping:**
{disease_vaccine_mapping}
"""


def get_vaccine(disease: str, farm_type: str) -> str:
    """Vaccine for a disease from the tables above, "NA" when there is none"""
    tables = {"pig": [pig_diseases], "poultry": [poultry_diseases]}.get(farm_type, [pig_diseases, poultry_diseases])
    for table in tables:
        for name, vaccine in table.items():
            if name.lower() == disease.lower():
                return vaccine
    return "NA"


def get_disease_info_via_llm(predicted_diseases: List[str], farm_type: str) -> List[Dict]:
    """Four-week plan written by the language model, using only the vaccines of the tables"""
    mapping = "\n".join(f"{disease}: {get_vaccine(disease, farm_type)}" for disease in predicted_diseases)
    messages = [
        SystemMessage(content=SYSTEM_PROMPT.format(disease_vaccine_mapping=mapping)),
        HumanMessage(content=f"Provide a 4-week preventive care schedule for these diseases: {', '.join(predicted_diseases)}"),
    ]
    output = call_llm(lambda llm: llm.with_structured_output(VaccineRoadmapOutput).invoke(messages))
    return [roadmap.model_dump() for roadmap in output.vaccine_roadmap]


def get_standard_roadmap(predicted_diseases: List[str], farm_type: str) -> List[Dict]:
    """The same plan without a language model: the vaccine is looked up, the steps are standard"""
    animals = {"pig": "pigs", "poultry": "birds"}.get(farm_type, "animals")
    roadmaps = []
    for disease in predicted_diseases:
        vaccine = get_vaccine(disease, farm_type)
        if vaccine == "NA":
            steps = {
                "vaccine_name": "Not Available",
                "brief": "No vaccine available - implement strict biosecurity and monitoring protocols",
                "week1": [f"Keep new or returning {animals} apart for the whole month", "Disinfect equipment and entry points every day"],
                "week2": [f"Check all {animals} daily for signs of {disease}", "Limit visitors and enforce the footbath"],
                "week3": ["Review waste and carcass disposal", f"Teach workers the signs of {disease} and whom to call"],
                "week4": ["Repair fencing and netting against wild animals", "Bring health records up to date and report suspicious cases"],
            }
        else:
            steps = {
                "vaccine_name": vaccine,
                "brief": f"Vaccination lowers the risk and severity of {disease}. A vet confirms whether and when to vaccinate.",
                "week1": ["Ask your vet whether this vaccine is approved and advised in your district", f"Check that all {animals} are healthy enough to be vaccinated"],
                "week2": [f"Vaccinate with {vaccine} as your vet directs", "Keep the vaccine cold until use and note the batch number"],
                "week3": [f"Watch {animals} for reactions and lower feed intake", "Record vaccination dates in the farm log"],
                "week4": [f"Look for early signs of {disease} every day", "Keep footbaths filled and visitor entry controlled"],
            }
        roadmaps.append({"disease_name": disease, **steps})
    return roadmaps
