import requests
from bs4 import BeautifulSoup
import json
from datetime import datetime

# State mapping
STATE_MAPPING = [
    {"state_id": "1", "state_name": "ANDHRA PRADESH"},
    {"state_id": "2", "state_name": "ARUNACHAL PRADESH"},
    {"state_id": "3", "state_name": "ASSAM"},
    {"state_id": "4", "state_name": "BIHAR"},
    {"state_id": "5", "state_name": "CHHATTISGARH"},
    {"state_id": "6", "state_name": "GOA"},
    {"state_id": "7", "state_name": "GUJARAT"},
    {"state_id": "8", "state_name": "HARYANA"},
    {"state_id": "9", "state_name": "HIMACHAL PRADESH"},
    {"state_id": "10", "state_name": "JAMMU & KASHMIR"},
    {"state_id": "11", "state_name": "JHARKHAND"},
    {"state_id": "12", "state_name": "KARNATAKA"},
    {"state_id": "13", "state_name": "KERALA"},
    {"state_id": "14", "state_name": "MADHYA PRADESH"},
    {"state_id": "15", "state_name": "MAHARASHTRA"},
    {"state_id": "16", "state_name": "MANIPUR"},
    {"state_id": "17", "state_name": "MEGHALAYA"},
    {"state_id": "18", "state_name": "MIZORAM"},
    {"state_id": "19", "state_name": "NAGALAND"},
    {"state_id": "20", "state_name": "ODISHA"},
    {"state_id": "21", "state_name": "PUNJAB"},
    {"state_id": "22", "state_name": "RAJASTHAN"},
    {"state_id": "23", "state_name": "SIKKIM"},
    {"state_id": "24", "state_name": "TAMIL NADU"},
    {"state_id": "25", "state_name": "TRIPURA"},
    {"state_id": "26", "state_name": "UTTAR PRADESH"},
    {"state_id": "27", "state_name": "UTTARAKHAND"},
    {"state_id": "28", "state_name": "WEST BENGAL"},
    {"state_id": "29", "state_name": "ANDAMAN & NICOBAR"},
    {"state_id": "30", "state_name": "CHANDIGARH"},
    {"state_id": "31", "state_name": "DADRA & NAGAR HAVE"},
    {"state_id": "32", "state_name": "DAMAN & DIU"},
    {"state_id": "33", "state_name": "DELHI"},
    {"state_id": "34", "state_name": "LAKSHADWEEP"},
    {"state_id": "35", "state_name": "PUDUCHERRY"},
    {"state_id": "36", "state_name": "TELANGANA"}
]

# Month mapping
MONTH_MAPPING = {
    "january": "1", "jan": "1",
    "february": "2", "feb": "2",
    "march": "3", "mar": "3",
    "april": "4", "apr": "4",
    "may": "5",
    "june": "6", "jun": "6",
    "july": "7", "jul": "7",
    "august": "8", "aug": "8",
    "september": "9", "sep": "9", "sept": "9",
    "october": "10", "oct": "10",
    "november": "11", "nov": "11",
    "december": "12", "dec": "12"
}


def get_state_id(state_name):
    """Convert state name to state ID"""
    state_name_upper = state_name.upper().strip()
    
    for state in STATE_MAPPING:
        if state["state_name"] == state_name_upper:
            return state["state_id"]
    
    # Try partial matching
    for state in STATE_MAPPING:
        if state_name_upper and state_name_upper in state["state_name"] or state["state_name"] in state_name_upper:
            return state["state_id"]
    
    return None


def get_month_number(month_input):
    """Convert month name or number to month number"""
    month_input = str(month_input).lower().strip()
    
    # If already a number between 1-12
    if month_input.isdigit() and 1 <= int(month_input) <= 12:
        return month_input
    
    # Try to find in month mapping
    if month_input in MONTH_MAPPING:
        return MONTH_MAPPING[month_input]
    
    return None


def scrape_disease_data(state_input, month_input):
    """
    Scrape disease forecast data from the API
    
    Args:
        state_input: State name or state ID
        month_input: Month name or month number (1-12)
    
    Returns:
        List of dictionaries containing the scraped data
    """
    # Convert inputs to proper format
    if state_input.isdigit():
        state_id = state_input
    else:
        state_id = get_state_id(state_input)
        if not state_id:
            print(f"Error: Could not find state ID for '{state_input}'")
            return None
    
    month_num = get_month_number(month_input)
    if not month_num:
        print(f"Error: Invalid month '{month_input}'")
        return None
    
    # Construct URL
    url = f"https://nivedi.res.in/Nadres_v2/all_disease_forecast_state_wise/get_records.php?state={state_id}&month={month_num}"
    
    print(f"Fetching data from: {url}")
    
    # Headers to mimic a regular browser request
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    }
    
    try:
        # Fetch the webpage with headers
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse HTML
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Find the table
        table = soup.find('table')
        if not table:
            print("Error: No table found on the page")
            return None
        
        # Extract data
        data = []
        rows = table.find_all('tr')[1:]  # Skip header row
        
        for row in rows:
            cols = row.find_all('td')
            if len(cols) >= 5:
                record = {
                    "state_name": cols[0].text.strip(),
                    "district_name": cols[1].text.strip(),
                    "disease_name": cols[2].text.strip(),
                    "month": cols[3].text.strip(),
                    "outcome": cols[4].text.strip()
                }
                data.append(record)
        
        print(f"Successfully scraped {len(data)} records")
        return data
    
    except requests.RequestException as e:
        print(f"Error fetching data: {e}")
        return None
    except Exception as e:
        print(f"Error parsing data: {e}")
        return None


def save_to_json(data, state_name=None, month=None, filename=None):
    """Save data to JSON file"""
    if not data:
        print("No data to save")
        return
    
    if not filename:
        if state_name and month:
            state_formatted = state_name.lower().replace(" ", "_")
            month_formatted = month.lower().replace(" ", "_")
            filename = f"disease_forewarning_scraped_{state_formatted}_{month_formatted}.json"
        else:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"disease_data_{timestamp}.json"
    
    try:
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=4, ensure_ascii=False)
        print(f"Data saved to: {filename}")
    except Exception as e:
        print(f"Error saving file: {e}")


def main():
    """Main function"""
    # Configure these variables
    state_name = "maharashtra"
    month = "jan"
    
    # Scrape data
    data = scrape_disease_data(state_name, month)
    
    if data:
        # Print data
        print("\n" + "="*80)
        print("SCRAPED DATA:")
        print("="*80)
        print(json.dumps(data, indent=4, ensure_ascii=False))
        print("="*80 + "\n")
        
        # Save to file
        save_to_json(data, state_name, month)
    else:
        print("Failed to scrape data")


if __name__ == "__main__":
    main()

