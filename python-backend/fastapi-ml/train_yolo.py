import os
import yaml
import shutil
import random
from ultralytics import YOLO
import torch
from pathlib import Path

# ============================================================
# CONFIGURATION
# ============================================================
DATASET_PATH = "./TEAM C.v1i.yolov8"  # Your dataset folder
MODEL_SIZE = "n"               # n, s, m, l, x
EPOCHS = 100                   # Training epochs
BATCH_SIZE = 16                # Lower if GPU runs out of memory
IMG_SIZE = 640                 
DEVICE = 'auto'                
VAL_SPLIT_RATIO = 0.2          # 20% of data goes to validation
# ============================================================

def auto_split_dataset(dataset_path):
    """Automatically splits train folder into train/valid if valid is missing"""
    print("\n" + "="*60)
    print("STEP 0: Checking/Splitting Dataset")
    print("="*60)
    
    base_path = Path(dataset_path)
    train_img_dir = base_path / "train" / "images"
    train_lbl_dir = base_path / "train" / "labels"
    val_img_dir = base_path / "valid" / "images"
    val_lbl_dir = base_path / "valid" / "labels"

    # 1. Check if valid folder already exists and has content
    if val_img_dir.exists() and any(val_img_dir.iterdir()):
        print("✓ Validation set already exists. Skipping split.")
        return

    # 2. Check if train exists
    if not train_img_dir.exists():
        print(f"❌ Error: Train folder not found at {train_img_dir}")
        return

    print(f"⚠ Validation set missing. Creating 80/20 split from {train_img_dir}...")

    # Create directories
    val_img_dir.mkdir(parents=True, exist_ok=True)
    val_lbl_dir.mkdir(parents=True, exist_ok=True)

    # Get all images
    # Supports common image extensions
    images = list(train_img_dir.glob("*.jpg")) + \
             list(train_img_dir.glob("*.jpeg")) + \
             list(train_img_dir.glob("*.png")) + \
             list(train_img_dir.glob("*.bmp"))
    
    if not images:
        print("❌ No images found in train folder!")
        return

    # Shuffle and Calculate split
    random.shuffle(images)
    num_val = int(len(images) * VAL_SPLIT_RATIO)
    
    print(f"  Total Images: {len(images)}")
    print(f"  Moving {num_val} images to validation...")

    # Move files
    count = 0
    for img_path in images[:num_val]:
        # Move Image
        shutil.move(str(img_path), str(val_img_dir / img_path.name))
        
        # Move Label (if exists)
        # We assume label has same name but .txt extension
        label_name = img_path.stem + ".txt"
        label_src = train_lbl_dir / label_name
        
        if label_src.exists():
            shutil.move(str(label_src), str(val_lbl_dir / label_name))
        
        count += 1

    print(f"✓ Moved {count} image/label pairs to {val_img_dir}")

def fix_data_yaml(dataset_path):
    """Fix the data.yaml file paths"""
    print("\n" + "="*60)
    print("STEP 1: Fixing data.yaml paths")
    print("="*60)
    
    data_yaml_path = os.path.join(dataset_path, "data.yaml")
    
    if not os.path.exists(data_yaml_path):
        print(f"❌ Error: data.yaml not found in {dataset_path}")
        return None
    
    # Read existing data.yaml
    with open(data_yaml_path, 'r') as f:
        data = yaml.safe_load(f)
    
    # Get absolute path
    abs_path = os.path.abspath(dataset_path)
    
    # Verify folders exist now
    train_folder = "train/images"
    val_folder = "valid/images"
    
    if not os.path.exists(os.path.join(dataset_path, "train")):
        print("❌ Error: Train folder missing")
        return None
        
    if not os.path.exists(os.path.join(dataset_path, "valid")):
        # Check for 'val' alternative
        if os.path.exists(os.path.join(dataset_path, "val")):
            val_folder = "val/images"
        else:
            print("❌ Error: Valid folder missing (Split failed?)")
            return None
    
    # Update paths
    data['path'] = abs_path
    data['train'] = train_folder
    data['val'] = val_folder
    
    # Write back
    with open(data_yaml_path, 'w') as f:
        yaml.dump(data, f, default_flow_style=False)
    
    print(f"✓ Fixed data.yaml")
    print(f"  Classes: {data.get('names', 'Unknown')}")
    
    return data_yaml_path

def train_model(data_yaml, model_size, epochs, batch_size, img_size, device):
    print("\n" + "="*60)
    print("STEP 3: Training YOLOv8 model")
    print("="*60)
    
    if device == 'auto':
        device = '0' if torch.cuda.is_available() else 'cpu'
    
    print(f"Device: {device}")
    
    model = YOLO(f'yolov8{model_size}.pt')
    
    results = model.train(
        data=data_yaml,
        epochs=epochs,
        imgsz=img_size,
        batch=batch_size,
        device=device,
        project='chicken_training',
        name='run',
        exist_ok=True,
        patience=50,
        save=True,
        plots=True,
        verbose=True
    )
    return results

def main():
    print("\n" + "🐔"*30)
    print("YOLOv8 Auto-Split Training")
    print("🐔"*30)
    
    # Step 0: Auto Split
    auto_split_dataset(DATASET_PATH)
    
    # Step 1: Fix yaml
    data_yaml = fix_data_yaml(DATASET_PATH)
    if not data_yaml: return
    
    # Step 2: Train
    try:
        train_model(data_yaml, MODEL_SIZE, EPOCHS, BATCH_SIZE, IMG_SIZE, DEVICE)
        print("\n✓ Training Complete. Check 'chicken_training/run/weights/best.pt'")
    except Exception as e:
        print(f"\n❌ Error: {e}")

if __name__ == "__main__":
    main()