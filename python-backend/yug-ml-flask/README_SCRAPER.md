# Disease Forecast Data Scraper

This script scrapes disease forecast data from the NADRES API for Indian states.

## Features

- Scrapes disease forecast data by state and month
- Supports both state names and state IDs
- Supports both month names and month numbers
- Automatically saves data to JSON file
- Intelligent state and month mapping

## Installation

The required packages should already be installed. If not, run:

```bash
pip install requests beautifulsoup4
```

## Usage

### Basic Usage

```bash
python scrape_disease_data.py <state_name_or_id> <month_name_or_number> [output_filename]
```

### Examples

#### Using state name and month number:
```bash
python scrape_disease_data.py MIZORAM 11
```

#### Using state ID and month name:
```bash
python scrape_disease_data.py 18 November
```

#### Using state name with spaces and specifying output file:
```bash
python scrape_disease_data.py "TAMIL NADU" 12 tamil_nadu_data.json
```

#### Using month name abbreviation:
```bash
python scrape_disease_data.py KERALA Dec
```

#### Using state ID and month number:
```bash
python scrape_disease_data.py 12 10
```

## State Mapping

The script supports all 36 Indian states and union territories:

| State ID | State Name |
|----------|------------|
| 1 | ANDHRA PRADESH |
| 2 | ARUNACHAL PRADESH |
| 3 | ASSAM |
| 4 | BIHAR |
| 5 | CHHATTISGARH |
| 6 | GOA |
| 7 | GUJARAT |
| 8 | HARYANA |
| 9 | HIMACHAL PRADESH |
| 10 | JAMMU & KASHMIR |
| 11 | JHARKHAND |
| 12 | KARNATAKA |
| 13 | KERALA |
| 14 | MADHYA PRADESH |
| 15 | MAHARASHTRA |
| 16 | MANIPUR |
| 17 | MEGHALAYA |
| 18 | MIZORAM |
| 19 | NAGALAND |
| 20 | ODISHA |
| 21 | PUNJAB |
| 22 | RAJASTHAN |
| 23 | SIKKIM |
| 24 | TAMIL NADU |
| 25 | TRIPURA |
| 26 | UTTAR PRADESH |
| 27 | UTTARAKHAND |
| 28 | WEST BENGAL |
| 29 | ANDAMAN & NICOBAR |
| 30 | CHANDIGARH |
| 31 | DADRA & NAGAR HAVE |
| 32 | DAMAN & DIU |
| 33 | DELHI |
| 34 | LAKSHADWEEP |
| 35 | PUDUCHERRY |
| 36 | TELANGANA |

## Month Input Formats

The script accepts multiple month formats:

- **Month number**: 1-12
- **Full month name**: January, February, March, etc.
- **Abbreviated month name**: Jan, Feb, Mar, etc.

All month names are case-insensitive.

## Output Format

The script outputs data in JSON format with the following structure:

```json
[
    {
        "state_name": "MIZORAM",
        "district_name": "Saiha",
        "disease_name": "African Swine Fever",
        "month": "November",
        "outcome": "Very High Risk"
    }
]
```

## Output Files

If no output filename is specified, the script automatically generates a filename with timestamp:
- Format: `disease_data_YYYYMMDD_HHMMSS.json`
- Example: `disease_data_20251130_194616.json`

## Error Handling

The script handles various errors:
- Invalid state names/IDs
- Invalid month names/numbers
- Network connection issues
- Missing or malformed HTML tables

## API Source

Data is fetched from:
```
https://nivedi.res.in/Nadres_v2/all_disease_forecast_state_wise/get_records.php
```

Parameters:
- `state`: State ID (1-36)
- `month`: Month number (1-12)


{'success': True, 'data': {'_id': '692ad38336ce3cb17f5ff7c1', 'personal_details': {'name': 'Vedica Naduvallappil Mrudul', 'phone': '8828250125', 'email': '', 'gender': 'female', 'category': 'OBC', 'annual_income': None}, 'aadhar_fields': {'aadhaar_number': '', 'aadhar_name': 'Vedica Naduvallappil Mrudul', 'aadhar_phone': '8828250125', 'aadhar_district': 'Mumbai', 'aadhar_state': 'Maharashtra', 'aadhar_pincode': '400066'}, 'location': {'land_size_acres': 0, 'village': 'Borivali', 'district': 'Mumbai', 'state': 'Maharashtra', 'pincode': '400066'}, 'species': {'species_type': 'poultry', 'poultry_details': {'production_type': 'broilers', 'flock_size': 1000, 'housing_type': 'open', 'batching_system': 'all-in-all-out'}, 'pig_details': {'production_type': None, 'herd_size': None, 'housing_type': None}}, 'monitoring': {'sensors': [], 'monitoring_equipment': []}, 'financial_profile': {'has_loan': False, 'has_insurance': False, 'loan_type': None, 'insurance_type': None}, 'password': '$2b$10$EbAnOLfjHBLCp4kpIWEkrutEsxAAAxbGdvgu6G9IjTRNFixUGiaoq', 'role': 'farmer', 'createdAt': '2025-11-29T11:05:39.713Z', '__v': 0}, 'message': 'Successfully received.'}