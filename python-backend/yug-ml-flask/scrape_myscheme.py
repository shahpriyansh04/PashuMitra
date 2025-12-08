"""
MyScheme.gov.in Scraper

This module scrapes government schemes from myScheme.gov.in related to:
- Poultry
- Chicken
- Pigs
- Piggery
- Animal Husbandry

Usage:
    python scrape_myscheme.py
    
    Or import and use:
    from scrape_myscheme import scrape_all_schemes, get_schemes_by_keyword
    schemes = scrape_all_schemes()
    schemes = get_schemes_by_keyword("poultry")
"""

import requests
from bs4 import BeautifulSoup
import json
from datetime import datetime
import time
from typing import List, Dict, Optional
import re

# Search keywords related to poultry, chicken, pigs, piggery, animal husbandry
SEARCH_KEYWORDS = [
    "poultry",
    "chicken",
    "pigs",
    "piggery",
    "animal husbandry"
]

BASE_URL = "https://www.myscheme.gov.in/search"


def get_headers():
    """Get headers to mimic a regular browser request"""
    return {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Cache-Control': 'max-age=0'
    }


def search_schemes_api(keyword: str) -> Optional[Dict]:
    """
    Search for schemes using the API endpoint
    
    Args:
        keyword: Search keyword
        
    Returns:
        Dictionary containing search results or None if failed
    """
    # Try to find API endpoint - common patterns
    api_endpoints = [
        f"https://www.myscheme.gov.in/api/search?q={keyword}",
        f"https://www.myscheme.gov.in/api/v1/search?q={keyword}",
        f"https://www.myscheme.gov.in/search/api?q={keyword}",
    ]
    
    for url in api_endpoints:
        try:
            response = requests.get(url, headers=get_headers(), timeout=10)
            if response.status_code == 200:
                try:
                    data = response.json()
                    return data
                except json.JSONDecodeError:
                    continue
        except Exception as e:
            print(f"Error trying API endpoint {url}: {e}")
            continue
    
    return None


def search_schemes_web(keyword: str) -> Optional[List[Dict]]:
    """
    Search for schemes by scraping the web page
    
    Args:
        keyword: Search keyword
        
    Returns:
        List of dictionaries containing scheme details or None if failed
    """
    schemes = []
    
    try:
        # Try POST request first (many search forms use POST)
        search_url = f"{BASE_URL}/"
        payload = {
            'search': keyword,
            'q': keyword,
            'query': keyword
        }
        
        # Try POST
        response = requests.post(search_url, headers=get_headers(), data=payload, timeout=15)
        
        # If POST fails, try GET with different query parameter patterns
        if response.status_code != 200:
            # Try different URL patterns
            url_patterns = [
                f"{BASE_URL}?query={keyword}",
                f"{BASE_URL}?q={keyword}",
                f"{BASE_URL}/?search={keyword}",
                f"{BASE_URL}?keyword={keyword}",
            ]
            
            for search_url in url_patterns:
                try:
                    response = requests.get(search_url, headers=get_headers(), timeout=15)
                    if response.status_code == 200:
                        break
                except:
                    continue
            
            if response.status_code != 200:
                # Last attempt with encoded keyword
                search_url = f"{BASE_URL}?query={requests.utils.quote(keyword)}"
                response = requests.get(search_url, headers=get_headers(), timeout=15)
        
        response.raise_for_status()
        
        # Parse HTML
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Try to find scheme cards/items - common patterns
        scheme_selectors = [
            'div.scheme-card',
            'div.scheme-item',
            'div[class*="scheme"]',
            'article.scheme',
            'div.search-result',
            'div.result-item',
            'li.scheme-list-item',
            'div.card',
            'div[data-scheme]'
        ]
        
        scheme_elements = []
        for selector in scheme_selectors:
            elements = soup.select(selector)
            if elements:
                scheme_elements = elements
                print(f"Found {len(elements)} schemes using selector: {selector}")
                break
        
        # If no specific scheme elements found, try to find any structured data
        if not scheme_elements:
            # Look for JSON-LD structured data
            json_scripts = soup.find_all('script', type='application/ld+json')
            for script in json_scripts:
                try:
                    data = json.loads(script.string)
                    if isinstance(data, dict) and 'name' in data:
                        schemes.append(data)
                    elif isinstance(data, list):
                        schemes.extend(data)
                except:
                    pass
            
            # Look for inline JSON data in script tags
            scripts = soup.find_all('script')
            for script in scripts:
                if script.string and ('scheme' in script.string.lower() or 'searchResult' in script.string or 'schemes' in script.string.lower()):
                    try:
                        # Try to extract JSON from script
                        # Look for JSON arrays or objects
                        json_patterns = [
                            r'\[.*"scheme".*\]',
                            r'\{.*"schemes".*\}',
                            r'\[.*\{.*"name".*\}.*\]',
                            r'schemes\s*[:=]\s*(\[.*?\])',
                            r'data\s*[:=]\s*(\[.*?\])'
                        ]
                        
                        for pattern in json_patterns:
                            json_match = re.search(pattern, script.string, re.DOTALL | re.IGNORECASE)
                            if json_match:
                                json_str = json_match.group(1) if json_match.groups() else json_match.group(0)
                                try:
                                    data = json.loads(json_str)
                                    if isinstance(data, list):
                                        schemes.extend(data)
                                    elif isinstance(data, dict):
                                        # Extract schemes array if present
                                        if 'schemes' in data:
                                            schemes.extend(data['schemes'] if isinstance(data['schemes'], list) else [data['schemes']])
                                        elif 'data' in data:
                                            schemes.extend(data['data'] if isinstance(data['data'], list) else [data['data']])
                                        else:
                                            schemes.append(data)
                                    break
                                except json.JSONDecodeError:
                                    continue
                    except:
                        pass
        
        # Extract scheme information from HTML elements
        for element in scheme_elements:
            scheme = {}
            
            # Try to extract scheme name
            name_selectors = ['h1', 'h2', 'h3', '.scheme-name', '.title', '[class*="title"]', '[class*="name"]']
            for selector in name_selectors:
                name_elem = element.select_one(selector)
                if name_elem:
                    scheme['name'] = name_elem.get_text(strip=True)
                    break
            
            # Try to extract description
            desc_selectors = ['.description', '.desc', 'p', '[class*="description"]', '[class*="desc"]']
            for selector in desc_selectors:
                desc_elem = element.select_one(selector)
                if desc_elem and desc_elem.get_text(strip=True):
                    scheme['description'] = desc_elem.get_text(strip=True)
                    break
            
            # Try to extract link
            link_elem = element.find('a', href=True)
            if link_elem:
                scheme['link'] = link_elem['href']
                if not scheme['link'].startswith('http'):
                    scheme['link'] = f"https://www.myscheme.gov.in{scheme['link']}"
            
            # Extract all text as fallback
            if 'name' not in scheme:
                text = element.get_text(strip=True)
                if text:
                    scheme['raw_text'] = text[:500]  # Limit to 500 chars
            
            # Extract any data attributes
            for attr, value in element.attrs.items():
                if 'data-' in attr:
                    scheme[attr] = value
            
            if scheme:
                scheme['keyword'] = keyword
                scheme['scraped_at'] = datetime.now().isoformat()
                schemes.append(scheme)
        
        # If still no schemes found, try to extract from page text
        if not schemes:
            # Look for any mention of schemes in the page
            page_text = soup.get_text()
            if keyword.lower() in page_text.lower():
                # Try to find scheme-related content
                scheme = {
                    'keyword': keyword,
                    'page_contains_keyword': True,
                    'scraped_at': datetime.now().isoformat(),
                    'note': 'Could not extract structured scheme data, but keyword found on page'
                }
                schemes.append(scheme)
        
        return schemes if schemes else None
        
    except requests.RequestException as e:
        print(f"Error fetching data for keyword '{keyword}': {e}")
        return None
    except Exception as e:
        print(f"Error parsing data for keyword '{keyword}': {e}")
        return None


def scrape_all_schemes() -> List[Dict]:
    """
    Scrape schemes for all keywords
    
    Returns:
        List of all scraped schemes
    """
    all_schemes = []
    
    print("="*80)
    print("Starting myScheme.gov.in Scraper")
    print("="*80)
    print(f"Search Keywords: {', '.join(SEARCH_KEYWORDS)}\n")
    
    for keyword in SEARCH_KEYWORDS:
        print(f"\nSearching for: '{keyword}'...")
        
        # Try API first
        api_result = search_schemes_api(keyword)
        if api_result:
            print(f"✓ Found API results for '{keyword}'")
            if isinstance(api_result, dict):
                schemes = api_result.get('schemes', api_result.get('data', api_result.get('results', [api_result])))
            elif isinstance(api_result, list):
                schemes = api_result
            else:
                schemes = [api_result]
            
            for scheme in schemes:
                if isinstance(scheme, dict):
                    scheme['keyword'] = keyword
                    scheme['scraped_at'] = datetime.now().isoformat()
                    scheme['source'] = 'api'
                    all_schemes.append(scheme)
        else:
            # Fallback to web scraping
            web_results = search_schemes_web(keyword)
            if web_results:
                print(f"✓ Found {len(web_results)} schemes via web scraping for '{keyword}'")
                for scheme in web_results:
                    if 'source' not in scheme:
                        scheme['source'] = 'web'
                    all_schemes.append(scheme)
            else:
                print(f"✗ No results found for '{keyword}'")
        
        # Be polite - wait between requests
        time.sleep(2)
    
    print(f"\n{'='*80}")
    print(f"Total schemes scraped: {len(all_schemes)}")
    print(f"{'='*80}\n")
    
    return all_schemes


def save_schemes_to_json(schemes: List[Dict], filename: Optional[str] = None):
    """
    Save schemes to JSON file
    
    Args:
        schemes: List of scheme dictionaries
        filename: Optional filename, otherwise auto-generated
    """
    if not schemes:
        print("No schemes to save")
        return
    
    if not filename:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"myscheme_scraped_{timestamp}.json"
    
    try:
        output = {
            'total_schemes': len(schemes),
            'keywords_searched': SEARCH_KEYWORDS,
            'scraped_at': datetime.now().isoformat(),
            'schemes': schemes
        }
        
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(output, f, indent=4, ensure_ascii=False)
        print(f"✓ Schemes saved to: {filename}")
        return filename
    except Exception as e:
        print(f"✗ Error saving file: {e}")
        return None


def get_schemes_by_keyword(keyword: str) -> List[Dict]:
    """
    Get schemes for a specific keyword
    
    Args:
        keyword: Search keyword
        
    Returns:
        List of schemes for that keyword
    """
    print(f"Searching for schemes with keyword: '{keyword}'")
    
    # Try API first
    api_result = search_schemes_api(keyword)
    if api_result:
        if isinstance(api_result, dict):
            schemes = api_result.get('schemes', api_result.get('data', api_result.get('results', [api_result])))
        elif isinstance(api_result, list):
            schemes = api_result
        else:
            schemes = [api_result]
        
        for scheme in schemes:
            if isinstance(scheme, dict):
                scheme['keyword'] = keyword
                scheme['scraped_at'] = datetime.now().isoformat()
                scheme['source'] = 'api'
        return schemes if isinstance(schemes, list) else [schemes]
    
    # Fallback to web scraping
    web_results = search_schemes_web(keyword)
    return web_results if web_results else []


def main():
    """Main function to scrape all schemes"""
    # Scrape schemes for all keywords
    all_schemes = scrape_all_schemes()
    
    if all_schemes:
        # Save to JSON
        filename = save_schemes_to_json(all_schemes)
        
        # Print summary
        print("\n" + "="*80)
        print("SCRAPING SUMMARY")
        print("="*80)
        print(f"Total schemes found: {len(all_schemes)}")
        
        # Group by keyword
        by_keyword = {}
        for scheme in all_schemes:
            keyword = scheme.get('keyword', 'unknown')
            if keyword not in by_keyword:
                by_keyword[keyword] = 0
            by_keyword[keyword] += 1
        
        print("\nSchemes by keyword:")
        for keyword, count in by_keyword.items():
            print(f"  {keyword}: {count}")
        
        print("\nSample schemes:")
        for i, scheme in enumerate(all_schemes[:3], 1):
            print(f"\n{i}. {scheme.get('name', 'N/A')}")
            if 'description' in scheme:
                desc = scheme['description'][:100] + "..." if len(scheme['description']) > 100 else scheme['description']
                print(f"   {desc}")
            if 'link' in scheme:
                print(f"   Link: {scheme['link']}")
        
        print(f"\n{'='*80}\n")
    else:
        print("No schemes were scraped. The website might require authentication or use JavaScript rendering.")
        print("Consider using Selenium for JavaScript-rendered content.")


if __name__ == "__main__":
    main()

