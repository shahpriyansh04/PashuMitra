import json
import os

import requests

# List of keywords to search
keywords = ["poultry", "pig", "pigs", "chicken", "chickens", "animal husbandary"]
# keywords = ["pig"]

payload = {}
headers = {
  'accept': 'application/json, text/plain, */*',
  'accept-language': 'en-IN,en-US;q=0.9,en;q=0.8,hi;q=0.7',
  'dnt': '1',
  'origin': 'https://www.myscheme.gov.in',
  'priority': 'u=1, i',
  'sec-ch-ua': '"Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"',
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-site',
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
  'x-api-key': os.getenv('MYSCHEME_API_KEY', '')
}

def fetch_slugs():
    """Unique slugs of all schemes that match the keywords"""
    # Use a set to store unique slugs
    slug_set = set()

    # Iterate through each keyword
    for keyword in keywords:
        print(f"\nFetching schemes for keyword: '{keyword}'...")
    
        # Build URL with current keyword
        url = f"https://api.myscheme.gov.in/search/v6/schemes?lang=en&q=%5B%5D&keyword={keyword}&sort=&from=0&size=100"
    
        try:
            response = requests.get(url, headers=headers, data=payload)
            response.raise_for_status()
        
            # Parse the JSON response
            response_data = response.json()
        
            # Extract slugs from data -> hits -> items
            items = response_data.get('data', {}).get('hits', {}).get('items', [])
        
            for item in items:
                slug = item.get('fields', {}).get('slug')
                if slug:
                    slug_set.add(slug)
        
            print(f"Found {len(items)} schemes for '{keyword}'")
        
        except Exception as e:
            print(f"Error fetching data for keyword '{keyword}': {e}")

    print("\n" + "="*50)
    print(f"Total Unique Slugs Extracted: {len(slug_set)}")
    print("="*50)
    return slug_set


def extract_text_from_children(children_list):
    """Recursively extract text from nested children structure"""
    text = ""
    if not children_list:
        return text
    
    for child in children_list:
        if isinstance(child, dict):
            # If child has 'text' key, extract it
            if 'text' in child:
                text += child['text']
            # If child has 'children', recurse
            if 'children' in child:
                text += extract_text_from_children(child['children'])
        elif isinstance(child, str):
            text += child
    
    return text


def scrape_scheme_details(slug):
    """Scrape detailed information for a given scheme slug"""
    url = f"https://api.myscheme.gov.in/schemes/v6/public/schemes?slug={slug}&lang=en"
    
    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        response_data = response.json()
        
        # Extract _id from the top level data
        scheme_id = response_data.get('data', {}).get('_id', '')
        
        # Extract 'en' data
        data = response_data.get('data', {}).get('en', {})
        
        # Extract required fields
        basic_details = data.get('basicDetails', {})
        scheme_content = data.get('schemeContent', {})
        eligibility_criteria = data.get('eligibilityCriteria', {})
        application_process = data.get('applicationProcess', [])
        
        # 1. Tags
        tags = basic_details.get('tags', [])
        
        # 2. Scheme Name
        scheme_name = basic_details.get('schemeName', '')
        
        # 3. Implementing Agency
        implementing_agency = basic_details.get('implementingAgency', '')
        
        # 4. References
        references = scheme_content.get('references', [])
        
        # 5. Detailed Description (Markdown)
        detailed_description_md = scheme_content.get('detailedDescription_md', '')
        
        # 6. Benefits (Markdown)
        benefits_md = scheme_content.get('benefits_md', '')
        
        # 7. Brief Description
        brief_description = scheme_content.get('briefDescription', '')
        
        # 8. Benefits (extracted from nested structure)
        benefits_list = scheme_content.get('benefits', [])
        benefits_text = ""
        for benefit in benefits_list:
            if isinstance(benefit, dict) and 'children' in benefit:
                benefits_text += extract_text_from_children(benefit['children']) + "\n"
        
        # 9. Eligibility Description (Markdown)
        eligibility_description_md = eligibility_criteria.get('eligibilityDescription_md', '')
        
        # 10. Application Process (extracted from all modes)
        application_process_text = ""
        for process_item in application_process:
            mode = process_item.get('mode', '')
            application_process_text += f"Mode: {mode}\n"
            
            # Extract from process_md if available
            if 'process_md' in process_item:
                application_process_text += process_item['process_md'] + "\n"
            
            # Extract from nested process structure
            process_list = process_item.get('process', [])
            for process in process_list:
                if isinstance(process, dict) and 'children' in process:
                    application_process_text += extract_text_from_children(process['children']) + "\n"
        
        # 11. Fetch Documents Required using scheme_id
        documents_required_text = ""
        documents_required_md = ""
        
        if scheme_id:
            try:
                docs_url = f"https://api.myscheme.gov.in/schemes/v6/public/schemes/{scheme_id}/documents?lang=en"
                docs_response = requests.get(docs_url, headers=headers)
                docs_response.raise_for_status()
                docs_data = docs_response.json()
                
                # Extract documents_required from nested structure
                en_data = docs_data.get('data', {}).get('en', {})
                documents_required_md = en_data.get('documentsRequired_md', '')
                
                # Also extract from nested children structure
                documents_list = en_data.get('documents_required', [])
                for doc_item in documents_list:
                    if isinstance(doc_item, dict) and 'children' in doc_item:
                        documents_required_text += extract_text_from_children(doc_item['children']) + "\n"
                
            except Exception as doc_error:
                print(f"  ⚠️  Could not fetch documents for {slug}: {doc_error}")
        
        # Build final scheme data
        scheme_data = {
            "_id": scheme_id,
            "slug": slug,
            "tags": tags,
            "schemeName": scheme_name,
            "implementingAgency": implementing_agency,
            "references": references,
            "detailedDescription": detailed_description_md,
            "benefits": benefits_md,
            "briefDescription": brief_description,
            "benefitsDetailed": benefits_text.strip(),
            "eligibilityDescription": eligibility_description_md,
            "applicationProcess": application_process_text.strip(),
            "documentsRequired": documents_required_md,
            "documentsRequiredDetailed": documents_required_text.strip()
        }
        
        return scheme_data
        
    except Exception as e:
        print(f"Error scraping scheme '{slug}': {e}")
        return None


def main():
    """Main function to scrape all schemes and return data"""
    # Scrape details for all slugs
    print("\n" + "="*50)
    print("Scraping detailed information for all schemes...")
    print("="*50)

    all_schemes_data = {}

    for slug in fetch_slugs():
        print(f"\nScraping details for: {slug}")
        scheme_data = scrape_scheme_details(slug)
        if scheme_data:
            all_schemes_data[slug] = scheme_data
            print(f"✓ Successfully scraped {slug}")

    # Save to JSON file
    output_filename = "government_schemes_detailed.json"
    with open(output_filename, 'w', encoding='utf-8') as f:
        json.dump(all_schemes_data, f, indent=2, ensure_ascii=False)

    print("\n" + "="*50)
    print(f"✓ Saved {len(all_schemes_data)} schemes to {output_filename}")
    print("="*50)
    
    return all_schemes_data


if __name__ == "__main__":
    main()
