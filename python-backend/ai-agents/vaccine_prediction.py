import requests
import json
from scrape_disease_data import scrape_disease_data
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_core.output_parsers import PydanticOutputParser
from pydantic import BaseModel, Field
from typing import List
import os
load_dotenv()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# Pydantic models for structured output
class WeekSchedule(BaseModel):
    week1: List[str] = Field(description="Two action items for week 1, each maximum 1 line")
    week2: List[str] = Field(description="Two action items for week 2, each maximum 1 line")
    week3: List[str] = Field(description="Two action items for week 3, each maximum 1 line")
    week4: List[str] = Field(description="Two action items for week 4, each maximum 1 line")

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

def get_farmer_context(id="692ad38336ce3cb17f5ff7c1"):
    """
    Fetch farmer context from node backend endpoint
    
    Args:
        id: farmer id (default: 692ad38336ce3cb17f5ff7c1)
    
    Returns:
        dict: current_farmer_context object
    """
    try:
        url = f"http://localhost:3000/farmer/get-by-id/{id}"
        response = requests.get(url)
        response.raise_for_status()
        
        response_data = response.json()
        farmer_data = response_data.get("data", {})
        
        current_farmer_context = {
            "current_farmer_state": farmer_data.get("location", {}).get("state", ""),
            "current_farmer_district": farmer_data.get("location", {}).get("district", ""),
            "current_farmer_farmtype": farmer_data.get("species", {}).get("species_type", "")
            # "current_farmer_farmtype": "pig" # Hardcoded for testing purposes
        }
        print(f"Farmer Context: {current_farmer_context}")
        return current_farmer_context
        
    except requests.exceptions.RequestException as e:
        print(f"Error fetching farmer context: {e}")
        return None


def get_disease_data(state_name, month):
    """
    Fetch disease data for given state and month
    
    Args:
        state_name: Name of the state
        month: Month abbreviation (e.g., 'jan', 'feb')
    Returns:
        list: List of disease records
    """
    data = scrape_disease_data(state_name, month)
    if data is not None:
        print(f"Fetched {len(data)} disease records for {state_name} in {month}")
    else:
        print("No data fetched")
    return data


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
        if "poultry" in farm_type:
            if disease_name in poultry_diseases_lower:
                filtered_data.append(record)
        elif "pig" in farm_type:
            if disease_name in pig_diseases_lower:
                filtered_data.append(record)
    
    print(f"Filtered {len(filtered_data)} diseases for {farm_type} farm")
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
    
    print(f"Found {len(predicted_diseases)} unique predicted diseases")
    return predicted_diseases

#add llm things here
def get_disease_info_via_llm(predicted_diseases, farmer_context):
    
    # Initialize Pydantic output parser
    parser = PydanticOutputParser(pydantic_object=VaccineRoadmapOutput)
    
    llm = ChatOpenAI(
                model_name="gpt-4o-mini",
                temperature=0.1,
                api_key=os.getenv("OPENAI_API_KEY")
            )
    
    # Get farm type to determine which disease dictionary to use
    farm_type = farmer_context.get("current_farmer_farmtype", "").lower()
    disease_vaccine_map = pig_diseases if "pig" in farm_type else poultry_diseases
    
    # Create disease-vaccine pairs for the prompt
    disease_vaccine_list = []
    for disease in predicted_diseases:
        vaccine = disease_vaccine_map.get(disease, "NA")
        disease_vaccine_list.append(f"{disease}: {vaccine}")
    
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

{format_instructions}
"""
    
    formatted_prompt = SYSTEM_PROMPT.format(
        disease_vaccine_mapping="\n".join(disease_vaccine_list),
        format_instructions=parser.get_format_instructions()
    )
    
    messages = [
        SystemMessage(content=formatted_prompt),
        HumanMessage(content=f"Provide a 4-week preventive care schedule for these diseases: {', '.join(predicted_diseases)}")
    ]
    
    # Invoke LLM and parse output
    response = llm.invoke(messages)
    parsed_output = parser.parse(response.content)
    
    return parsed_output

if __name__ == "__main__":
    current_farmer_context = get_farmer_context()
    if current_farmer_context:
        state = current_farmer_context["current_farmer_state"]
        month = "jan"  # Example month; this can be modified as needed
        disease_data = get_disease_data(state, month)
        print("Disease Data:", disease_data)
        print("=="*80)
        filtered_diseases = filter_diseases_by_farm_type(disease_data, current_farmer_context)
        print("Filtered Diseases:", filtered_diseases)
        print("=="*80)
        
        # Save filtered diseases to JSON file
        if filtered_diseases:
            farm_type = current_farmer_context["current_farmer_farmtype"]
            filename = f"filtered_diseases_{state.lower()}_{month}_{farm_type}.json"
            with open(filename, 'w') as f:
                json.dump(filtered_diseases, f, indent=4)
            print(f"Filtered diseases saved to {filename}")
        predicted_disease_names = get_predicted_diseases(filtered_diseases)
        print("Predicted Diseases:", predicted_disease_names)
        print("=="*80)
        if predicted_disease_names:
            llm_response = get_disease_info_via_llm(predicted_disease_names, current_farmer_context)
            print("LLM Response:")
            print(llm_response.model_dump_json(indent=2))



