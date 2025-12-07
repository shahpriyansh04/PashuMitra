import cv2
import numpy as np
from ultralytics import YOLO
from deep_sort_realtime.deepsort_tracker import DeepSort
from scipy.spatial.distance import cdist
import time
import torch
import torch.nn as nn

# -----------------------
# Config
# -----------------------
YOLO_MODEL = "best.pt"  # Your trained chicken model
INPUT_VIDEO = "videoplayback.mp4"
OUTPUT_VIDEO = "output_chicken_huddling.mp4"
DETECT_CONF = 0.25  # Lowered from 0.3 for better detection
NMS_IOU = 0.45
MIN_CHICKENS_FOR_HUDDLE = 4  # Renamed from MIN_PIGS
HUDDLE_DISTANCE_PX = 80  # Adjust if chickens are smaller/larger
HUDDLE_PERSIST_FRAMES = 15
CLASS_FILTER = [0]  # Detect only chickens (class 0)
DEVICE = 'cuda'  # Use GPU (change to 'cpu' if no GPU available)

# -----------------------
# Safe loading for PyTorch >=2.6
# -----------------------
import ultralytics.nn.tasks
import ultralytics.nn.modules

torch.serialization.add_safe_globals([
    ultralytics.nn.tasks.DetectionModel,
    ultralytics.nn.modules.Conv,
    ultralytics.nn.modules.C2f,
    ultralytics.nn.modules.SPPF,
    ultralytics.nn.modules.Detect,
    ultralytics.nn.modules.Bottleneck,
    nn.Sequential,
    nn.ModuleList,
    nn.Upsample,
    nn.Conv2d,
    nn.BatchNorm2d,
    nn.SiLU,
    nn.Identity,
])

# -----------------------
# Load YOLOv8 model on GPU
# -----------------------
print("Loading YOLOv8 chicken model:", YOLO_MODEL)

# Check GPU availability
if DEVICE != 'cpu':
    if torch.cuda.is_available():
        print(f"✓ GPU Available: {torch.cuda.get_device_name(0)}")
        print(f"  GPU Memory: {torch.cuda.get_device_properties(0).total_memory / 1e9:.2f} GB")
    else:
        print("⚠ Warning: GPU not available, falling back to CPU")
        DEVICE = 'cpu'
else:
    print("Using CPU")

model = YOLO(YOLO_MODEL)
model.to(DEVICE)  # Move model to GPU

# -----------------------
# Init Deep SORT tracker
# -----------------------
tracker = DeepSort(
    max_age=30,
    n_init=3,  # Increased from 1 for more stable tracking
    nms_max_overlap=1.0,
    max_iou_distance=0.7,
    embedder="mobilenet",  # Lightweight embedder
    embedder_gpu=True  # Use GPU for embedder (faster)
)

# -----------------------
# Utility functions
# -----------------------
def yolo_to_detections(yolo_results, conf_thresh=DETECT_CONF, class_filter=None):
    """Convert YOLO results to detection format"""
    detections = []
    r = yolo_results[0]
    boxes = r.boxes
    if boxes is None:
        return detections
    for box in boxes:
        conf = float(box.conf[0])
        cls = int(box.cls[0])
        if conf < conf_thresh:
            continue
        if class_filter is not None and cls not in class_filter:
            continue
        x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
        detections.append([x1, y1, x2, y2, conf, cls])
    return detections

def extract_centroids_from_tracks(tracks):
    """Extract center points from confirmed tracks"""
    centroids = []
    for t in tracks:
        if not t.is_confirmed():
            continue
        x1, y1, x2, y2 = map(int, t.to_tlbr())
        centroids.append([(x1 + x2)/2, (y1 + y2)/2])
    return np.array(centroids) if centroids else np.array([])

def detect_huddling(centroids, dist_thresh=HUDDLE_DISTANCE_PX, min_group_size=MIN_CHICKENS_FOR_HUDDLE):
    """Detect if chickens are huddling together"""
    if centroids is None or len(centroids) < min_group_size:
        return False, []
    
    # Calculate distance matrix
    dmat = cdist(centroids, centroids)
    
    # Find chickens that are close to each other
    close = dmat < dist_thresh
    cluster_sizes = close.sum(axis=1)
    
    # Find which chickens are part of a huddle
    huddling_indices = np.where(cluster_sizes >= min_group_size)[0]
    
    return len(huddling_indices) >= min_group_size, huddling_indices

# -----------------------
# Video I/O
# -----------------------
cap = cv2.VideoCapture(INPUT_VIDEO)
if not cap.isOpened():
    raise RuntimeError(f"Could not open input video: {INPUT_VIDEO}")

fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

fourcc = cv2.VideoWriter_fourcc(*"mp4v")
out = cv2.VideoWriter(OUTPUT_VIDEO, fourcc, fps, (w, h))

print(f"Video: {w}x{h} @ {fps} fps")
print(f"Total frames: {total_frames}")
print(f"Output: {OUTPUT_VIDEO}")
print(f"Device: {DEVICE}")
print(f"Detecting class: {CLASS_FILTER} (chickens)")
print("\nProcessing on GPU - This should be fast!")
print("-" * 60)

# Huddle tracking
huddle_counter = 0
frame_idx = 0
start_time = time.time()
huddle_events = []  # Track huddle events

while True:
    ret, frame = cap.read()
    if not ret:
        break
    frame_idx += 1

    # YOLO inference on CPU
    results = model.predict(
        frame,
        imgsz=640,
        conf=DETECT_CONF,
        iou=NMS_IOU,
        verbose=False,
        device=DEVICE  # Explicitly use CPU
    )
    detections_xyxy = yolo_to_detections(results, class_filter=CLASS_FILTER)

    # Prepare tracking inputs
    track_inputs = []
    for d in detections_xyxy:
        x1, y1, x2, y2, conf, cls = d
        track_inputs.append(([x1, y1, x2, y2], conf, {"class": cls}))

    # Update tracker
    tracks = tracker.update_tracks(track_inputs, frame=frame)
    confirmed_tracks = [t for t in tracks if t.is_confirmed()]
    centroids = extract_centroids_from_tracks(confirmed_tracks)

    # Huddling detection
    is_huddling_now, huddling_indices = detect_huddling(centroids)
    huddle_counter = huddle_counter + 1 if is_huddling_now else 0
    final_huddle = huddle_counter >= HUDDLE_PERSIST_FRAMES

    # Record huddle event
    if final_huddle and (not huddle_events or huddle_events[-1]['end'] < frame_idx - 30):
        huddle_events.append({'start': frame_idx, 'end': frame_idx})
    elif final_huddle and huddle_events:
        huddle_events[-1]['end'] = frame_idx

    # Draw annotations
    for idx, t in enumerate(confirmed_tracks):
        x1, y1, x2, y2 = map(int, t.to_tlbr())
        
        # Color code: red if huddling, green if not
        is_in_huddle = idx in huddling_indices if len(huddling_indices) > 0 else False
        color = (0, 0, 255) if is_in_huddle else (10, 200, 255)
        
        cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
        cv2.putText(frame, f"ID:{t.track_id}", (x1, y1-6),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
        
        # Draw centroid
        cx = int((x1 + x2) / 2)
        cy = int((y1 + y2) / 2)
        cv2.circle(frame, (cx, cy), 3, (0, 255, 0), -1)

    # Huddle warning banner
    if final_huddle:
        # Red banner
        cv2.rectangle(frame, (0, 0), (w, 100), (0, 0, 200), -1)
        cv2.putText(frame, "HUDDLING DETECTED!", (30, 60),
                   cv2.FONT_HERSHEY_SIMPLEX, 1.5, (255, 255, 255), 4)
        cv2.putText(frame, f"Chickens in huddle: {len(huddling_indices)}", (30, 90),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

    # Status info
    cv2.putText(frame, f"Frame: {frame_idx}/{total_frames}", (30, h-40),
               cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
    cv2.putText(frame, f"Chickens tracked: {len(confirmed_tracks)}", (30, h-16),
               cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)

    # Write frame
    out.write(frame)
    
    # Display (optional, comment out for faster processing)
    cv2.imshow("chicken-huddle-detection", frame)
    if cv2.waitKey(1) & 0xFF == 27:  # ESC to quit
        print("\nStopped by user")
        break

    # Progress update every 30 frames
    if frame_idx % 30 == 0:
        elapsed = time.time() - start_time
        fps_processing = frame_idx / elapsed
        eta = (total_frames - frame_idx) / fps_processing if fps_processing > 0 else 0
        print(f"Progress: {frame_idx}/{total_frames} | "
              f"Speed: {fps_processing:.1f} fps | "
              f"ETA: {eta/60:.1f} min")

end_time = time.time()
total_time = end_time - start_time

# Summary
print("\n" + "="*60)
print("PROCESSING COMPLETE")
print("="*60)
print(f"Total frames processed: {frame_idx}")
print(f"Processing time: {total_time:.1f}s ({total_time/60:.1f} minutes)")
print(f"Average speed: {frame_idx/total_time:.1f} fps")
print(f"\nHuddle events detected: {len(huddle_events)}")
for i, event in enumerate(huddle_events, 1):
    duration = (event['end'] - event['start']) / fps
    print(f"  Event {i}: Frames {event['start']}-{event['end']} ({duration:.1f}s)")
print(f"\nOutput saved: {OUTPUT_VIDEO}")
print("="*60)

cap.release()
out.release()
cv2.destroyAllWindows()