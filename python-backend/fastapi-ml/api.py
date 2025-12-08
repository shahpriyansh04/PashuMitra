import os
import io
import json
from typing import Optional
os.environ['CUDA_VISIBLE_DEVICES'] = '-1'
os.environ['TF_XLA_FLAGS'] = '--tf_xla_enable_xla_devices=false'
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'  # suppress TF info/warning logs
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from PIL import Image
import numpy as np
import tensorflow as tf

app = FastAPI(title="Disease prediction API")
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import json
import os
from pathlib import Path
PIG_WEIGHTS = os.environ.get("PIG_WEIGHTS", "pig.h5")
PIG_CLASSES_JSON = os.environ.get("PIG_CLASSES_JSON", "class_indices.json")
CHICKEN_WEIGHTS = os.environ.get("CHICKEN_WEIGHTS", "chicken.h5")
CHICKEN_TRAIN_CSV = os.environ.get("CHICKEN_TRAIN_CSV", "train_predictions.csv")

IMG_SIZE = (224, 224)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# File paths
OUTPUT_VIDEO = "output_simple.mp4"
OUTPUT_JSON = "analysis_results.json"

analysis_data = None

def load_class_names_from_json(path: str):
    if not os.path.exists(path):
        return None
    try:
        with open(path, "r") as f:
            ci = json.load(f)
        num = len(ci)
        class_names = [None] * num
        for name, idx in ci.items():
            class_names[int(idx)] = name
        return class_names
    except Exception:
        return None


def load_class_names_from_train_csv(path: str):
    import csv

    if not os.path.exists(path):
        return None
    try:
        labels = set()
        with open(path, newline="") as f:
            reader = csv.DictReader(f)
            for r in reader:
                if r.get("label",None) is not None:
                    labels.add(r["label"])
                else:
                    labels.add(r["predicted_label"])
        return sorted(list(labels))
    except Exception:
        return None


def build_model(class_count: int,model:str = "pig"):
    try:
        img_shape = (IMG_SIZE[0], IMG_SIZE[1], 3)
        base_model = tf.keras.applications.efficientnet.EfficientNetB3(
            include_top=False, weights="imagenet", input_shape=img_shape, pooling="max"
        )
        if model == "pig":
            base_model.trainable = True
        else :
            base_model.trainable = False
        model = tf.keras.Sequential(
            [
                base_model,
                tf.keras.layers.Dense(256, activation="relu"),
                tf.keras.layers.Dropout(rate=0.45, seed=123),
                tf.keras.layers.Dense(class_count, activation="softmax"),
            ]
        )
        return model
    except Exception as e:
        print(e)


def try_load_model(weights_path: str, class_names: Optional[list],model:str = "pig"):
    if class_names is None:
        return None
    if not os.path.exists(weights_path):
        return None
    try:
        model = build_model(len(class_names),model)
        model.load_weights(weights_path)

        return model
    except Exception as e:
        print(e)
        return None


# Load pig model and classes if available
pig_class_names = load_class_names_from_json(
    PIG_CLASSES_JSON
) or load_class_names_from_train_csv(CHICKEN_TRAIN_CSV)
pig_model = try_load_model(PIG_WEIGHTS, pig_class_names,"pig")

# Load chicken model and classes if available
chicken_class_names = load_class_names_from_train_csv(CHICKEN_TRAIN_CSV)
print(chicken_class_names)
chicken_model = try_load_model(CHICKEN_WEIGHTS, chicken_class_names,"chicken")


def preprocess_image_bytes(data: bytes):
    img = Image.open(io.BytesIO(data)).convert("RGB")
    img = img.resize(IMG_SIZE)
    arr = np.array(img, dtype=np.float32)  # Keep as 0-255
    batch = np.expand_dims(arr, axis=0)
    batch = tf.keras.applications.efficientnet.preprocess_input(batch)
    return batch

def _preprocess_upload_file(file_bytes: bytes, target_size=(224,224)):
    img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    img = img.resize(target_size)
    arr = np.array(img, dtype=np.float32)
    batch = np.expand_dims(arr, axis=0)
    return preprocess_image_bytes(batch)

def predict_from_model(model, class_names, batch):
    preds = model.predict(batch)
    print(preds)
    scores = preds[0]
    idx = int(np.argmax(scores))
    return {"pred_label": class_names[idx], "confidence": float(scores[idx])}


@app.post("/predict/pig")
async def predict_pig(file: UploadFile = File(...)):
    print(pig_model)
    print(pig_class_names)
    if pig_model is None or pig_class_names is None:
        raise HTTPException(
            status_code=500, detail="Pig model or class mapping not available on server"
        )
    data = await file.read()
    batch = preprocess_image_bytes(data)
    res = predict_from_model(pig_model, pig_class_names, batch)
    return JSONResponse(res)


@app.post("/predict/chicken")
async def predict_chicken(file: UploadFile = File(...)):
    if chicken_model is None or chicken_class_names is None:
        raise HTTPException(
            status_code=500,
            detail="Chicken model or class mapping not available on server",
        )
    data = await file.read()
    batch = preprocess_image_bytes(data)
    res = predict_from_model(chicken_model, chicken_class_names, batch)
    return JSONResponse(res)




@app.post("/predict/auto")
async def predict_auto(file: UploadFile = File(...), threshold: float = 0.0):
    """
    Upload image, runs both pig and chicken models and routes to the one
    with higher top-probability. If `threshold` > 0, require chosen top-prob >= threshold.
    """
    contents = await file.read()
    try:
        batch = preprocess_image_bytes(contents)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

    # predict
    try:
        pig_pred = pig_model.predict(batch)[0]      # shape (num_pig_classes,)
    except Exception as e:
        pig_pred = None
    try:
        chick_pred = chicken_model.predict(batch)[0]  # shape (num_chick_classes,)
    except Exception as e:
        chick_pred = None

    if pig_pred is None and chick_pred is None:
        raise HTTPException(status_code=500, detail="Both models unavailable")

    pig_top = float(np.max(pig_pred)) if pig_pred is not None else -1.0
    pig_idx = int(np.argmax(pig_pred)) if pig_pred is not None else None
    chick_top = float(np.max(chick_pred)) if chick_pred is not None else -1.0
    chick_idx = int(np.argmax(chick_pred)) if chick_pred is not None else None

    # choose
    if pig_top >= chick_top:
        chosen = "pig"
        top_score = pig_top
        label = pig_class_names[pig_idx] if pig_idx is not None else None
    else:
        chosen = "chicken"
        top_score = chick_top
        label = chicken_class_names[chick_idx] if chick_idx is not None else None

    # optional threshold to avoid low-confidence routing
    if threshold and top_score < threshold:
        return {
            "model_chosen": None,
            "reason": "low_confidence",
            "pig_top": pig_top,
            "chicken_top": chick_top,
        }

    return {
        "model_chosen": chosen,
        "predicted_label": label,
        "confidence": top_score,
        "pig_top": pig_top,
        "chicken_top": chick_top,
    }

@app.get("/")
def root():
    info = {
        "routes": ["/predict/pig (POST, file)", "/predict/chicken (POST, file)"],
        "pig_loaded": pig_model is not None,
        "chicken_loaded": chicken_model is not None,
    }
    return info



@app.on_event("startup")
async def load_analysis_results():
    """Load pre-processed analysis results on startup"""
    global analysis_data
    
    if not os.path.exists(OUTPUT_JSON):
        print(f"⚠ Warning: {OUTPUT_JSON} not found!")
        print("Please run 'process_video.py' first to generate analysis results.")
        return
    
    if not os.path.exists(OUTPUT_VIDEO):
        print(f"⚠ Warning: {OUTPUT_VIDEO} not found!")
        print("Please run 'process_video.py' first to generate output video.")
        return
    
    with open(OUTPUT_JSON, 'r') as f:
        analysis_data = json.load(f)
    
    print("✓ Analysis results loaded successfully")
    print(f"  - Huddle events: {len(analysis_data['huddle_events'])}")
    print(f"  - Chickens tracked: {len(analysis_data['movement_tracking'])}")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    if not analysis_data:
        raise HTTPException(
            status_code=503,
            detail="Analysis results not available. Please run 'process_video.py' first."
        )
    return {
        "status": "healthy",
        "data_available": True,
        "video_available": os.path.exists(OUTPUT_VIDEO)
    }


@app.get("/analysis")
async def get_full_analysis():
    """Get complete analysis results including huddle events and movement tracking"""
    if not analysis_data:
        raise HTTPException(
            status_code=503,
            detail="Analysis results not available. Please run 'process_video.py' first."
        )
    
    return {
        "status": "success",
        "data": analysis_data
    }


@app.get("/huddle-events")
async def get_huddle_events():
    """Get only huddle detection events with timestamps"""
    if not analysis_data:
        raise HTTPException(
            status_code=503,
            detail="Analysis results not available. Please run 'process_video.py' first."
        )
    
    return {
        "status": "success",
        "huddle_events": analysis_data['huddle_events'],
        "total_events": len(analysis_data['huddle_events']),
        "video_info": analysis_data['video_info']
    }


@app.get("/movement/{track_id}")
async def get_movement_tracking(track_id: int):
    """Get movement tracking data for a specific chicken ID"""
    if not analysis_data:
        raise HTTPException(
            status_code=503,
            detail="Analysis results not available. Please run 'process_video.py' first."
        )
    
    track_id_str = str(track_id)
    
    if track_id_str not in analysis_data['movement_tracking']:
        raise HTTPException(
            status_code=404,
            detail=f"Track ID {track_id} not found in analysis results"
        )
    
    movement_data = analysis_data['movement_tracking'][track_id_str]
    
    # Calculate movement statistics
    total_frames = len(movement_data)
    moving_frames = sum(1 for m in movement_data if m['is_moving'])
    stationary_frames = total_frames - moving_frames
    
    return {
        "status": "success",
        "track_id": track_id,
        "movement_data": movement_data,
        "statistics": {
            "total_frames_tracked": total_frames,
            "frames_moving": moving_frames,
            "frames_stationary": stationary_frames,
            "percent_moving": round((moving_frames / total_frames * 100), 2) if total_frames > 0 else 0
        }
    }


@app.get("/movement")
async def get_all_movement_tracking():
    """Get movement tracking data for all chickens"""
    if not analysis_data:
        raise HTTPException(
            status_code=503,
            detail="Analysis results not available. Please run 'process_video.py' first."
        )
    
    # Calculate statistics for each track
    movement_summary = {}
    for track_id, movement_data in analysis_data['movement_tracking'].items():
        total_frames = len(movement_data)
        moving_frames = sum(1 for m in movement_data if m['is_moving'])
        
        movement_summary[track_id] = {
            "total_frames_tracked": total_frames,
            "frames_moving": moving_frames,
            "frames_stationary": total_frames - moving_frames,
            "percent_moving": round((moving_frames / total_frames * 100), 2) if total_frames > 0 else 0
        }
    
    return {
        "status": "success",
        "movement_tracking": analysis_data['movement_tracking'],
        "summary": movement_summary,
        "total_chickens": len(movement_summary)
    }


@app.get("/video")
async def download_video():
    """Download the annotated output video"""
    if not os.path.exists(OUTPUT_VIDEO):
        raise HTTPException(
            status_code=404,
            detail="Output video not found. Please run 'process_video.py' first."
        )
    
    return FileResponse(
        OUTPUT_VIDEO,
        media_type="video/mp4",
        filename="chicken_analysis.mp4"
    )


@app.get("/video/stream")
async def stream_video():
    """Stream the output video"""
    if not os.path.exists(OUTPUT_VIDEO):
        raise HTTPException(
            status_code=404,
            detail="Output video not found. Please run 'process_video.py' first."
        )
    
    def iterfile():
        with open(OUTPUT_VIDEO, mode="rb") as file:
            yield from file
    
    return StreamingResponse(
        iterfile(),
        media_type="video/mp4"
    )


@app.get("/summary")
async def get_summary():
    """Get a quick summary of the analysis"""
    if not analysis_data:
        raise HTTPException(
            status_code=503,
            detail="Analysis results not available. Please run 'process_video.py' first."
        )
    
    # Calculate overall statistics
    total_chickens = len(analysis_data['movement_tracking'])
    total_huddle_events = len(analysis_data['huddle_events'])
    
    # Calculate total huddling time
    total_huddle_time = sum(
        event['end_time'] - event['start_time']
        for event in analysis_data['huddle_events']
    )
    
    return {
        "status": "success",
        "summary": {
            "total_chickens_tracked": total_chickens,
            "total_huddle_events": total_huddle_events,
            "total_huddle_time_seconds": round(total_huddle_time, 2),
            "video_duration_seconds": analysis_data['video_info']['duration_seconds'],
            "huddle_percentage": round(
                (total_huddle_time / analysis_data['video_info']['duration_seconds'] * 100), 2
            ) if analysis_data['video_info']['duration_seconds'] > 0 else 0
        },
        "processing_info": analysis_data['processing_info']
    }
