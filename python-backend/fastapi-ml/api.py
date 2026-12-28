"""
Photo diagnosis and camera results.

The trained weights are not in the repository. Without them the photo endpoints
return a fixed sample marked `demo: true`: the photo is not analysed.
TensorFlow is imported only when weights are present.
"""
import csv
import io
import json
import os
import threading
from pathlib import Path

os.environ.setdefault("CUDA_VISIBLE_DEVICES", "-1")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import uvicorn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from PIL import Image, UnidentifiedImageError

BASE_DIR = Path(__file__).resolve().parent
IMG_SIZE = (224, 224)
MAX_UPLOAD_BYTES = 10 * 1024 * 1024


def data_file(env_name: str, default: str) -> Path:
    path = Path(os.getenv(env_name, default))
    return path if path.is_absolute() else BASE_DIR / path


def load_pig_classes() -> list:
    indices = json.loads(data_file("PIG_CLASSES_JSON", "class_indices.json").read_text())
    return sorted(indices, key=indices.get)


def load_chicken_classes() -> list:
    with open(data_file("CHICKEN_TRAIN_CSV", "train_predictions.csv"), newline="") as f:
        return sorted({row.get("label") or row["predicted_label"] for row in csv.DictReader(f)})


class PhotoModel:
    """EfficientNetB3 classifier for one animal, loaded on first use"""

    def __init__(self, weights: Path, classes: list, demo_label: str):
        self.weights, self.classes, self.demo_label = weights, classes, demo_label
        self._model = None
        self._lock = threading.Lock()

    @property
    def available(self) -> bool:
        return self.weights.exists()

    def _load(self):
        import tensorflow as tf

        base = tf.keras.applications.efficientnet.EfficientNetB3(
            include_top=False, weights=None, input_shape=(*IMG_SIZE, 3), pooling="max"
        )
        model = tf.keras.Sequential([
            base,
            tf.keras.layers.Dense(256, activation="relu"),
            tf.keras.layers.Dropout(rate=0.45, seed=123),
            tf.keras.layers.Dense(len(self.classes), activation="softmax"),
        ])
        # The saved weights include the EfficientNet layers
        model.load_weights(str(self.weights))
        return model

    def predict(self, image: Image.Image) -> dict:
        if not self.available:
            return {
                "pred_label": self.demo_label,
                "confidence": 0.78,
                "demo": True,
                "note": "Sample result. The photo was not analysed because the trained model is not installed on this server.",
            }
        import numpy as np

        with self._lock:
            if self._model is None:
                self._model = self._load()
        batch = np.expand_dims(np.array(image.resize(IMG_SIZE), dtype=np.float32), axis=0)
        scores = self._model.predict(batch, verbose=0)[0]
        best = int(np.argmax(scores))
        return {"pred_label": self.classes[best], "confidence": float(scores[best]), "demo": False}


MODELS = {
    "pig": PhotoModel(data_file("PIG_WEIGHTS", "pig.h5"), load_pig_classes(), "Infected_Parasitic_Mange"),
    "chicken": PhotoModel(data_file("CHICKEN_WEIGHTS", "chicken.h5"), load_chicken_classes(), "Coccidiosis"),
}

app = FastAPI(title="Disease prediction API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip().rstrip("/") for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)


def read_image(file: UploadFile) -> Image.Image:
    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The photo is larger than 10 MB")
    try:
        return Image.open(io.BytesIO(data)).convert("RGB")
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail="This file is not a photo that can be read")


@app.get("/")
@app.get("/health")
def health():
    return {"status": "ok", **{f"{name}_model_loaded": model.available for name, model in MODELS.items()}}


@app.post("/predict/auto")
def predict_auto(file: UploadFile = File(...), threshold: float = 0.0):
    """
    Runs both models and keeps the one with the higher top probability.
    With a `threshold`, a less certain result is not returned as a diagnosis.
    """
    image = read_image(file)
    results = {name: model.predict(image) for name, model in MODELS.items() if model.available}
    if not results:
        return {"model_chosen": "chicken", **MODELS["chicken"].predict(image)}
    chosen = max(results, key=lambda name: results[name]["confidence"])
    if results[chosen]["confidence"] < threshold:
        return {"model_chosen": None, "reason": "low_confidence", "demo": False}
    return {"model_chosen": chosen, **results[chosen]}


@app.post("/predict/{animal}")
def predict(animal: str, file: UploadFile = File(...)):
    if animal not in MODELS:
        raise HTTPException(status_code=404, detail="Choose pig or chicken")
    return MODELS[animal].predict(read_image(file))


# ----- Results of the camera scripts (huddler.py) for recorded clips -----

ANALYSES = {"1": "analysis_results.json", "2": "analysis_results_2.json"}


def load_analysis(clip: str) -> dict:
    if clip not in ANALYSES:
        raise HTTPException(status_code=404, detail="Unknown clip")
    return json.loads((BASE_DIR / ANALYSES[clip]).read_text())


def movement_summary(frames: list) -> dict:
    moving = sum(1 for frame in frames if frame["is_moving"])
    return {
        "total_frames_tracked": len(frames),
        "frames_moving": moving,
        "frames_stationary": len(frames) - moving,
        "percent_moving": round(moving / len(frames) * 100, 2) if frames else 0,
    }


@app.get("/analysis")
def get_full_analysis(clip: str = "1"):
    """Huddle events and movement of every tracked bird"""
    return {"status": "success", "data": load_analysis(clip)}


@app.get("/huddle-events")
def get_huddle_events(clip: str = "1"):
    data = load_analysis(clip)
    return {
        "status": "success",
        "huddle_events": data["huddle_events"],
        "total_events": len(data["huddle_events"]),
        "video_info": data["video_info"],
    }


@app.get("/movement")
def get_all_movement_tracking(clip: str = "1"):
    tracking = load_analysis(clip)["movement_tracking"]
    return {
        "status": "success",
        "movement_tracking": tracking,
        "summary": {track: movement_summary(frames) for track, frames in tracking.items()},
        "total_chickens": len(tracking),
    }


@app.get("/movement/{track_id}")
def get_movement_tracking(track_id: int, clip: str = "1"):
    frames = load_analysis(clip)["movement_tracking"].get(str(track_id))
    if frames is None:
        raise HTTPException(status_code=404, detail=f"Track ID {track_id} not found in analysis results")
    return {"status": "success", "track_id": track_id, "movement_data": frames, "statistics": movement_summary(frames)}


OUTPUT_VIDEO = data_file("OUTPUT_VIDEO", "output_simple.mp4")


@app.get("/video")
@app.get("/video/stream")
def get_video():
    """The annotated clip written by huddler.py"""
    if not OUTPUT_VIDEO.exists():
        raise HTTPException(status_code=404, detail="Output video not found. Run huddler.py first.")
    return FileResponse(OUTPUT_VIDEO, media_type="video/mp4", filename="chicken_analysis.mp4")


@app.get("/summary")
def get_summary(clip: str = "1"):
    """Get a quick summary of the analysis"""
    data = load_analysis(clip)
    duration = data["video_info"]["duration_seconds"]
    huddle_time = sum(event["end_time"] - event["start_time"] for event in data["huddle_events"])
    return {
        "status": "success",
        "summary": {
            "total_chickens_tracked": len(data["movement_tracking"]),
            "total_huddle_events": len(data["huddle_events"]),
            "total_huddle_time_seconds": round(huddle_time, 2),
            "video_duration_seconds": duration,
            "huddle_percentage": round(huddle_time / duration * 100, 2) if duration else 0,
        },
        "processing_info": data["processing_info"],
    }


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8001")))
