"""python -m unittest: every sample case must rank its own disease first"""
import json
import os
import unittest
from pathlib import Path

os.environ.pop("GEMINI_API_KEY", None)

from app import app  # noqa: E402
from symptom_normalizer import get_normalizer  # noqa: E402

CASES = {case["test_id"]: case["input"] for case in json.loads(Path(__file__).with_name("test_samples.json").read_text(encoding="utf-8"))["test_cases"]}
EXPECTED = {
    "poultry_avian_influenza_severe": "avian_influenza",
    "poultry_newcastle_nervous_signs": "newcastle_disease",
    "poultry_crd_chronic": "chronic_respiratory_disease",
    "poultry_coccidiosis_bloody_diarrhea": "coccidiosis",
    "pig_asf_severe": "african_swine_fever",
    "pig_csf_nervous": "classical_swine_fever",
    "pig_fmd_lameness": "foot_and_mouth_disease",
    "pig_prrs_blue_ear": "prrs",
    "pig_asf_with_hindi_observations": "african_swine_fever",
}


class ExpertSystemTest(unittest.TestCase):
    def analyze(self, case):
        response = app.test_client().post("/analyze", json=case)
        self.assertEqual(response.status_code, 200)
        return response.get_json()

    def test_samples_rank_their_disease_first(self):
        for test_id, disease in EXPECTED.items():
            with self.subTest(test_id):
                self.assertEqual(self.analyze(CASES[test_id])["primary_suspect"]["disease_id"], disease)

    def test_healthy_farms(self):
        for test_id in ("poultry_healthy_baseline", "pig_healthy_baseline"):
            self.assertEqual(self.analyze(CASES[test_id])["risk_level"], "HEALTHY")

    def test_log_without_sensors(self):
        self.assertEqual(self.analyze({"animal_type": "poultry"})["risk_level"], "HEALTHY")

    def test_keywords_match_whole_words(self):
        self.assertNotIn("bloody diarrhea", get_normalizer().normalize_observations(["birds are tired", "reduced movement"]))


if __name__ == "__main__":
    unittest.main()
