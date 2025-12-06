import os
import csv
import json
from typing import List

import numpy as np
import pandas as pd
import tensorflow as tf

# Reuse the same image size as the model
IMG_SIZE = (224, 224)


def load_model_weights(weights_path: str):
    """Recreate architecture and load weights (matches ml.py)."""
    img_shape = (IMG_SIZE[0], IMG_SIZE[1], 3)
    # Recreate base + top layers (same as ml.py)
    base_model = tf.keras.applications.efficientnet.EfficientNetB3(
        include_top=False, weights="imagenet", input_shape=img_shape, pooling="max"
    )
    base_model.trainable = True
    model = tf.keras.Sequential([
        base_model,
        tf.keras.layers.Dense(256, activation="relu"),
        tf.keras.layers.Dropout(rate=0.45, seed=123),
    ])
    return model


def batch_predict(model: tf.keras.Model, filepaths: List[str], batch_size: int = 32):
    """Predict probabilities for a list of image filepaths using EfficientNet preprocessing."""
    preprocess = tf.keras.applications.efficientnet.preprocess_input
    results = []
    n = len(filepaths)
    for start in range(0, n, batch_size):
        chunk = filepaths[start : start + batch_size]
        imgs = []
        for p in chunk:
            img = tf.keras.utils.load_img(p, target_size=IMG_SIZE)
            arr = tf.keras.utils.img_to_array(img)
            imgs.append(arr)
        batch = np.stack(imgs, axis=0)
        batch = preprocess(batch)
        preds = model.predict(batch)
        for pred in preds:
            results.append(pred)
    return np.stack(results, axis=0)


def main(csv_path: str = "train/1/train_data.csv", images_dir: str = "train/1/Train", out_csv: str = "predictions.csv", top_k: int = 1):
    df = pd.read_csv(csv_path)

    # Build class_names from unique labels in CSV (alphabetical) — ensure this matches your training mapping.
    unique_labels = sorted(df['label'].unique().tolist())
    class_names = unique_labels
    class_count = len(class_names)
    print('Detected classes:', class_names)

    # Recreate full model including final Dense now that we know class_count
    img_shape = (IMG_SIZE[0], IMG_SIZE[1], 3)
    base_model = tf.keras.applications.efficientnet.EfficientNetB3(
        include_top=False, weights='imagenet', input_shape=img_shape, pooling='max'
    )
    base_model.trainable = False
    model = tf.keras.Sequential([
        base_model,
        tf.keras.layers.Dense(256, activation='relu'),
        tf.keras.layers.Dropout(rate=0.45, seed=123),
        tf.keras.layers.Dense(class_count, activation='softmax')
    ])

    model.compile(optimizer=tf.keras.optimizers.Adamax(learning_rate=0.001), loss='categorical_crossentropy')

    # Try to load weights (pig.h5 expected at repo root or same folder)
    weights_candidates = [
        'chicken.h5',
        os.path.join(os.path.dirname(csv_path), '..', 'chicken.h5'),
    ]
    weights_loaded = False
    for w in weights_candidates:
        w = os.path.abspath(w)
        if os.path.exists(w):
            try:
                model.load_weights(w)
                print('Loaded weights from', w)
                weights_loaded = True
                break
            except Exception as e:
                print('Failed to load weights from', w, ':', e)

    if not weights_loaded:
        raise RuntimeError('Could not find or load model weights. Place pig.h5 in the repo root or provide a path.')

    # Build filepaths
    filepaths = [os.path.join(images_dir, fname) for fname in df['images'].tolist()]

    # Validate files exist
    missing = [p for p in filepaths if not os.path.exists(p)]
    if missing:
        print(f'Warning: {len(missing)} image files not found. Example missing:', missing[:3])

    # Predict in batches
    preds = batch_predict(model, filepaths, batch_size=32)

    # For each prediction, pick top_k
    rows = []
    for idx, prob in enumerate(preds):
        if top_k == 1:
            pred_idx = int(np.argmax(prob))
            pred_label = class_names[pred_idx]
            confidence = float(prob[pred_idx])
            rows.append({
                'image': os.path.basename(filepaths[idx]),
                'true_label': df.loc[idx,'label'],
                'predicted_label': pred_label,
                'confidence': confidence,
            })
        else:
            top_idx = prob.argsort()[-top_k:][::-1]
            top = [(class_names[i], float(prob[i])) for i in top_idx]
            rows.append({
                'image': os.path.basename(filepaths[idx]),
                'true_label': df.loc[idx,'label'],
                'top_predictions': json.dumps(top),
            })

    out_df = pd.DataFrame(rows)
    out_df.to_csv(out_csv, index=False)
    print('Wrote predictions to', out_csv)


if __name__ == '__main__':
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument('--csv', default='train/1/train_data.csv')
    p.add_argument('--images', default='train/1/Train')
    p.add_argument('--out', default='predictions.csv')
    p.add_argument('--topk', default=1, type=int)
    args = p.parse_args()
    main(csv_path=args.csv, images_dir=args.images, out_csv=args.out, top_k=args.topk)
