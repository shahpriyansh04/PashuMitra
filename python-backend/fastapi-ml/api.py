import os
import io
import json
from typing import Optional

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from PIL import Image
import numpy as np
import tensorflow as tf

app = FastAPI(title="Disease prediction API")

PIG_WEIGHTS = os.environ.get("PIG_WEIGHTS", "pig.h5")
PIG_CLASSES_JSON = os.environ.get("PIG_CLASSES_JSON", "class_indices.json")
CHICKEN_WEIGHTS = os.environ.get("CHICKEN_WEIGHTS", "chicken.h5")
CHICKEN_TRAIN_CSV = os.environ.get("CHICKEN_TRAIN_CSV", "train_predictions.csv")

IMG_SIZE = (224, 224)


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

