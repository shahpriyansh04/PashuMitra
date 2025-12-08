import requests
import json
from scrape_disease_data import scrape_disease_data
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
import os
load_dotenv()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# Comprehensive list of pig diseases
pig_diseases = [
    "African Swine Fever",
    "Classical Swine fever",
    "Swine Influenza",
    "Porcine Reproductive and Respiratory Syndrome (PRRS)",
    "Porcine Epidemic Diarrhea (PED)",
    "Transmissible Gastroenteritis (TGE)",
    "Porcine Circovirus",
    "Pseudorabies (Aujeszky's Disease)",
    "Swine Erysipelas",
    "Swine Dysentery",
    "Atrophic Rhinitis",
    "Porcine Parvovirus",
    "Actinobacillosis",
    "Salmonellosis",
    "Colibacillosis",
    "Streptococcosis",
    "Glasser's Disease",
    "Mycoplasma Pneumonia",
    "Pleuropneumonia",
    "Swine Vesicular Disease",
    "Trichinellosis",
    "Toxoplasmosis",
    "Cysticercosis"
]

# Comprehensive list of poultry diseases
poultry_diseases = [
    "Avian Influenza",
    "Newcastle Disease",
    "Infectious Bronchitis",
    "Infectious Bursal Disease (Gumboro)",
    "Marek's Disease",
    "Fowl Pox",
    "Avian Encephalomyelitis",
    "Infectious Laryngotracheitis",
    "Egg Drop Syndrome",
    "Fowl Cholera (Pasteurellosis)",
    "Pullorum Disease",
    "Fowl Typhoid",
    "Salmonellosis",
    "Colibacillosis",
    "Chronic Respiratory Disease (CRD)",
    "Mycoplasma Gallisepticum",
    "Mycoplasma Synoviae",
    "Avian Coccidiosis",
    "Necrotic Enteritis",
    "Infectious Coryza",
    "Botulism",
    "Aspergillosis",
    "Candidiasis",
    "Histomoniasis (Blackhead Disease)",
    "Avian Reovirus Infection",
    "Chicken Anemia Virus",
    "Runting-Stunting Syndrome",
    "Lymphoid Leukosis",
    "Reticuloendotheliosis"
]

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
            # "current_farmer_farmtype": farmer_data.get("species", {}).get("species_type", "")
            "current_farmer_farmtype": "pig" # Hardcoded for testing purposes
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
    
    # Convert disease lists to lowercase for comparison
    pig_diseases_lower = [disease.lower() for disease in pig_diseases]
    poultry_diseases_lower = [disease.lower() for disease in poultry_diseases]
    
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
def get_disease_info_via_llm(predicted_diseases):
    
    llm = ChatOpenAI(
                model_name="gpt-4o-mini",
                temperature=0.1,
                api_key=os.getenv("OPENAI_API_KEY")
            )
    
    SYSTEM_PROMPT = """
You are an expert veterinarian specializing in pig and poultry disease prevention and vaccination protocols.

For each disease listed below, provide a 4-week preventive care schedule:

**If a vaccine exists:**
- COMPULSORY: State the vaccine name on top before the week-wise schedule (e.g., "Vaccine: Live Attenuated Vaccine (Lapinised)" for Classical Swine Fever)
- Then provide week-by-week vaccination schedule and supportive care
- Include preparatory measures in Week 1 if needed (such as deworming, vitamin supplementation with ADE + Selenium + B-complex, health checks)
- Schedule actual vaccination in appropriate week with proper timing

**If no vaccine exists:**
- State "Vaccine: Not available"
- Then provide week-by-week preventive measures, biosecurity steps, and health monitoring
- Include supportive care like vitamins, deworming, nutrition management as needed

**Format for each disease:**
Disease Name:
Vaccine: [Vaccine name if available, or "Not available"]
Week 1: [Brief action, maximum 1-2 lines - include prep work if vaccination scheduled]
Week 2: [Brief action, maximum 1-2 lines]
Week 3: [Brief action, maximum 1-2 lines]
Week 4: [Brief action, maximum 1-2 lines]
Tips: [Any important notes or tips or precautions or details about the vaccine]

IMPORTANT: Keep each week's description to maximum 1-2 lines. Be concise and practical for farmers. Use bullet points when listing multiple actions.

**Diseases to address:** {disease_names}
"""

            
    formatted_prompt = SYSTEM_PROMPT.format(
            disease_names= ", ".join(predicted_diseases)
    )
            
    messages = [
        SystemMessage(content=formatted_prompt),
        HumanMessage(content="Give me a 4-week preventive care schedule for the above diseases.")
    ]
            
    return llm.invoke(messages)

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
            llm_response = get_disease_info_via_llm(predicted_disease_names)
            print("LLM Response:", llm_response.content)



