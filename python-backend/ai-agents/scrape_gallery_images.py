import requests
from bs4 import BeautifulSoup
import os
from datetime import datetime
import re
try:
    from PIL import Image
    import pytesseract
    OCR_AVAILABLE = True
except ImportError:
    OCR_AVAILABLE = False
    print("Warning: PIL or pytesseract not available. Images will not be renamed.")


def extract_text_from_image(image_path):
    """
    Extract text from image using OCR
    
    Args:
        image_path: Path to the image file
    
    Returns:
        Extracted text or None if failed
    """
    if not OCR_AVAILABLE:
        return None
    
    try:
        img = Image.open(image_path)
        # Extract text from top portion of image where title is
        width, height = img.size
        # Crop top 10% of image where title typically is
        cropped = img.crop((0, 0, width, int(height * 0.15)))
        text = pytesseract.image_to_string(cropped)
        return text.strip()
    except Exception as e:
        print(f"  OCR error: {e}")
        return None


def parse_risk_prediction_text(text):
    """
    Parse the risk prediction text to extract disease name and month/year
    
    Expected format: "Risk Prediction of {disease} for the month of {month} {year}"
    
    Returns:
        tuple: (disease_name, month_year) or (None, None) if parsing failed
    """
    if not text:
        return None, None
    
    # Try to match the pattern
    pattern = r"Risk\s+[Pp]rediction\s+of\s+(.+?)\s+for\s+the\s+month\s+of\s+(\w+\s+\d{4})"
    match = re.search(pattern, text, re.IGNORECASE)
    
    if match:
        disease = match.group(1).strip()
        month_year = match.group(2).strip()
        
        # Clean up disease name
        disease = disease.replace('  ', ' ').strip()
        # Replace special characters for filename
        disease_clean = re.sub(r'[^\w\s-]', '', disease).replace(' ', '_').lower()
        month_year_clean = month_year.replace(' ', '_')
        
        return disease_clean, month_year_clean
    
    return None, None


def rename_image_based_on_content(filepath, output_dir):
    """
    Rename image based on OCR text extraction
    
    Args:
        filepath: Current path to the image
        output_dir: Directory containing the image
    
    Returns:
        New filename or original filename if renaming failed
    """
    print(f"  Extracting text from image...")
    text = extract_text_from_image(filepath)
    
    if text:
        print(f"  Extracted: {text[:100]}...")
        disease, month_year = parse_risk_prediction_text(text)
        
        if disease and month_year:
            new_filename = f"{disease}_{month_year}.png"
            new_filepath = os.path.join(output_dir, new_filename)
            
            try:
                os.rename(filepath, new_filepath)
                print(f"  ✓ Renamed to: {new_filename}")
                return new_filename
            except Exception as e:
                print(f"  ✗ Failed to rename: {e}")
                return os.path.basename(filepath)
        else:
            print(f"  ✗ Could not parse disease/month from text")
    else:
        print(f"  ✗ Could not extract text")
    
    return os.path.basename(filepath)

def scrape_gallery_images(url, output_dir="gallery_images"):
    """
    Scrape images from the NADRES gallery page
    
    Args:
        url: URL of the gallery page
        output_dir: Directory to save downloaded images
    """
    # Create output directory if it doesn't exist
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        print(f"Created directory: {output_dir}")
    
    # Headers to mimic a regular browser request
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    }
    
    print(f"Fetching gallery page: {url}")
    
    try:
        # Fetch the webpage
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse HTML
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Find all image tags
        images = soup.find_all('img')
        
        if not images:
            print("No images found on the page")
            return
        
        print(f"Found {len(images)} images on the page")
        
        downloaded = 0
        failed = 0
        
        for img in images:
            img_src = img.get('src')
            
            if not img_src:
                continue
            
            # Skip if not an assets PNG
            if 'assets/' not in img_src or not img_src.endswith('.png'):
                continue
            
            # Construct full URL if relative
            if img_src.startswith('assets/'):
                img_url = f"https://nivedi.res.in/Nadres_v2/{img_src}"
            elif img_src.startswith('/'):
                img_url = f"https://nivedi.res.in{img_src}"
            else:
                img_url = img_src
            
            # Extract filename
            filename = os.path.basename(img_src)
            
            try:
                print(f"Downloading: {filename} from {img_url}")
                
                # Download image
                img_response = requests.get(img_url, headers=headers, timeout=15)
                img_response.raise_for_status()
                
                # Save with temporary filename first
                temp_filepath = os.path.join(output_dir, f"temp_{filename}")
                with open(temp_filepath, 'wb') as f:
                    f.write(img_response.content)
                
                print(f"✓ Downloaded: {filename} ({len(img_response.content)} bytes)")
                
                # Extract text and rename based on OCR
                if OCR_AVAILABLE:
                    final_filename = rename_image_based_on_content(temp_filepath, output_dir)
                    filepath = os.path.join(output_dir, final_filename)
                else:
                    # Just rename from temp to original filename
                    filepath = os.path.join(output_dir, filename)
                    os.rename(temp_filepath, filepath)
                
                downloaded += 1
                
            except requests.RequestException as e:
                failed += 1
                print(f"✗ Failed to download {filename}: {e}")
                continue
        
        print("\n" + "="*80)
        print(f"Download Summary:")
        print(f"  Successfully downloaded: {downloaded}")
        print(f"  Failed: {failed}")
        print(f"  Total images found: {len(images)}")
        print(f"  Images saved to: {os.path.abspath(output_dir)}")
        print("="*80)
        
    except requests.RequestException as e:
        print(f"Error fetching gallery page: {e}")
        return
    except Exception as e:
        print(f"Error: {e}")
        return


def main():
    """Main function"""
    # Gallery URL
    gallery_url = "https://nivedi.res.in/Nadres_v2/gallary.html"
    
    # Output directory for images
    output_directory = "disease_risk_maps"
    
    # Scrape and download images
    scrape_gallery_images(gallery_url, output_directory)


if __name__ == "__main__":
    main()
