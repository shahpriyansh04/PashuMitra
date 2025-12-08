# import cv2
# import numpy as np
# from ultralytics import YOLO
# from deep_sort_realtime.deepsort_tracker import DeepSort
# from scipy.spatial.distance import cdist
# import time
# import torch
# import torch.nn as nn
# import json
# from collections import defaultdict

# # -----------------------
# # Config
# # -----------------------
# YOLO_MODEL = "best.pt"
# INPUT_VIDEO = "input_2.mp4"
# OUTPUT_VIDEO = "output_simple_2.mp4"
# OUTPUT_JSON = "analysis_results_2.json"
# DETECT_CONF = 0.25
# NMS_IOU = 0.45
# MIN_CHICKENS_FOR_HUDDLE = 4
# HUDDLE_DISTANCE_PX = 80
# HUDDLE_PERSIST_FRAMES = 15
# CLASS_FILTER = [0]
# DEVICE = 'cuda'

# # Movement detection config
# MOVEMENT_CHECK_FRAMES = 10  # Check position over last N frames
# MOVEMENT_THRESHOLD_PX = 15  # Minimum distance to consider "moving"

# # Performance optimization
# SKIP_FRAMES = 1  # Process every Nth frame (1 = all frames, 2 = every other frame)

# # -----------------------
# # Safe loading for PyTorch >=2.6
# # -----------------------
# import ultralytics.nn.tasks
# import ultralytics.nn.modules

# torch.serialization.add_safe_globals([
#     ultralytics.nn.tasks.DetectionModel,
#     ultralytics.nn.modules.Conv,
#     ultralytics.nn.modules.C2f,
#     ultralytics.nn.modules.SPPF,
#     ultralytics.nn.modules.Detect,
#     ultralytics.nn.modules.Bottleneck,
#     nn.Sequential,
#     nn.ModuleList,
#     nn.Upsample,
#     nn.Conv2d,
#     nn.BatchNorm2d,
#     nn.SiLU,
#     nn.Identity,
# ])

# # -----------------------
# # Load YOLOv8 model
# # -----------------------
# print("Loading YOLOv8 chicken model:", YOLO_MODEL)

# if DEVICE != 'cpu':
#     if torch.cuda.is_available():
#         print(f"✓ GPU Available: {torch.cuda.get_device_name(0)}")
#         print(f"  GPU Memory: {torch.cuda.get_device_properties(0).total_memory / 1e9:.2f} GB")
#     else:
#         print("⚠ Warning: GPU not available, falling back to CPU")
#         DEVICE = 'cpu'
# else:
#     print("Using CPU")

# model = YOLO(YOLO_MODEL)
# model.to(DEVICE)

# # -----------------------
# # Init Deep SORT tracker
# # -----------------------
# tracker = DeepSort(
#     max_age=30,
#     n_init=3,
#     nms_max_overlap=1.0,
#     max_iou_distance=0.7,
#     embedder="mobilenet",
#     embedder_gpu=True if DEVICE == 'cuda' else False
# )

# # -----------------------
# # Movement tracking
# # -----------------------
# track_history = defaultdict(list)  # {track_id: [(frame, cx, cy), ...]}

# def is_moving(track_id, current_frame, cx, cy):
#     """Determine if a chicken is moving based on centroid history"""
#     history = track_history[track_id]
#     history.append((current_frame, cx, cy))
    
#     # Keep only recent history
#     history = [h for h in history if current_frame - h[0] <= MOVEMENT_CHECK_FRAMES]
#     track_history[track_id] = history
    
#     if len(history) < 2:
#         return False
    
#     # Calculate total distance moved
#     positions = np.array([(h[1], h[2]) for h in history])
#     distances = np.sqrt(np.sum(np.diff(positions, axis=0)**2, axis=1))
#     total_distance = np.sum(distances)
    
#     return total_distance > MOVEMENT_THRESHOLD_PX

# # -----------------------
# # Utility functions
# # -----------------------
# def yolo_to_detections(yolo_results, conf_thresh=DETECT_CONF, class_filter=None):
#     detections = []
#     r = yolo_results[0]
#     boxes = r.boxes
#     if boxes is None:
#         return detections
#     for box in boxes:
#         conf = float(box.conf[0])
#         cls = int(box.cls[0])
#         if conf < conf_thresh:
#             continue
#         if class_filter is not None and cls not in class_filter:
#             continue
#         x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
#         detections.append([x1, y1, x2, y2, conf, cls])
#     return detections

# def extract_centroids_from_tracks(tracks):
#     centroids = []
#     for t in tracks:
#         if not t.is_confirmed():
#             continue
#         x1, y1, x2, y2 = map(int, t.to_tlbr())
#         centroids.append([(x1 + x2)/2, (y1 + y2)/2])
#     return np.array(centroids) if centroids else np.array([])

# def detect_huddling(centroids, dist_thresh=HUDDLE_DISTANCE_PX, min_group_size=MIN_CHICKENS_FOR_HUDDLE):
#     if centroids is None or len(centroids) < min_group_size:
#         return False, []
    
#     dmat = cdist(centroids, centroids)
#     close = dmat < dist_thresh
#     cluster_sizes = close.sum(axis=1)
#     huddling_indices = np.where(cluster_sizes >= min_group_size)[0]
    
#     return len(huddling_indices) >= min_group_size, huddling_indices

# # -----------------------
# # Video Processing
# # -----------------------
# cap = cv2.VideoCapture(INPUT_VIDEO)
# if not cap.isOpened():
#     raise RuntimeError(f"Could not open input video: {INPUT_VIDEO}")

# fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
# w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
# h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
# total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

# fourcc = cv2.VideoWriter_fourcc(*"mp4v")
# out = cv2.VideoWriter(OUTPUT_VIDEO, fourcc, fps, (w, h))

# print(f"Video: {w}x{h} @ {fps} fps")
# print(f"Total frames: {total_frames}")
# print(f"Output: {OUTPUT_VIDEO}")
# print(f"Device: {DEVICE}")
# print("\nProcessing...")
# print("-" * 60)

# # Analysis data
# huddle_counter = 0
# frame_idx = 0
# start_time = time.time()
# huddle_events = []
# movement_log = defaultdict(list)  # {track_id: [(frame, is_moving), ...]}

# while True:
#     ret, frame = cap.read()
#     if not ret:
#         break
#     frame_idx += 1
    
#     # Skip frames for faster processing (optional)
#     if SKIP_FRAMES > 1 and frame_idx % SKIP_FRAMES != 0:
#         out.write(frame)  # Write unprocessed frame to maintain video length
#         continue

#     # YOLO inference
#     results = model.predict(
#         frame,
#         imgsz=640,
#         conf=DETECT_CONF,
#         iou=NMS_IOU,
#         verbose=False,
#         device=DEVICE
#     )
#     detections_xyxy = yolo_to_detections(results, class_filter=CLASS_FILTER)

#     # Prepare tracking inputs
#     track_inputs = []
#     for d in detections_xyxy:
#         x1, y1, x2, y2, conf, cls = d
#         track_inputs.append(([x1, y1, x2, y2], conf, {"class": cls}))

#     # Update tracker
#     tracks = tracker.update_tracks(track_inputs, frame=frame)
#     confirmed_tracks = [t for t in tracks if t.is_confirmed()]
#     centroids = extract_centroids_from_tracks(confirmed_tracks)

#     # Huddling detection
#     is_huddling_now, huddling_indices = detect_huddling(centroids)
#     huddle_counter = huddle_counter + 1 if is_huddling_now else 0
#     final_huddle = huddle_counter >= HUDDLE_PERSIST_FRAMES

#     # Record huddle event
#     if final_huddle and (not huddle_events or huddle_events[-1]['end_frame'] < frame_idx - 30):
#         huddle_events.append({
#             'start_frame': frame_idx,
#             'end_frame': frame_idx,
#             'start_time': frame_idx / fps,
#             'end_time': frame_idx / fps
#         })
#     elif final_huddle and huddle_events:
#         huddle_events[-1]['end_frame'] = frame_idx
#         huddle_events[-1]['end_time'] = frame_idx / fps

#     # Draw simple annotations (only boxes and IDs)
#     for idx, t in enumerate(confirmed_tracks):
#         x1, y1, x2, y2 = map(int, t.to_tlbr())
#         cx = int((x1 + x2) / 2)
#         cy = int((y1 + y2) / 2)
        
#         # Check if moving
#         moving = is_moving(t.track_id, frame_idx, cx, cy)
#         movement_log[t.track_id].append({
#             'frame': frame_idx,
#             'timestamp': frame_idx / fps,
#             'is_moving': bool(moving)  # Convert to native Python bool
#         })
        
#         # Draw bounding box (simple green)
#         cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
        
#         # Draw ID
#         cv2.putText(frame, f"ID:{t.track_id}", (x1, y1-6),
#                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

#     # Write frame
#     out.write(frame)
    
#     # Optional: Display (COMMENT OUT FOR 3-5x SPEED BOOST)
#     # cv2.imshow("Processing", frame)
#     # if cv2.waitKey(1) & 0xFF == 27:
#     #     print("\nStopped by user")
#     #     break

#     # Progress update
#     if frame_idx % 30 == 0:
#         elapsed = time.time() - start_time
#         fps_processing = frame_idx / elapsed
#         eta = (total_frames - frame_idx) / fps_processing if fps_processing > 0 else 0
#         print(f"Progress: {frame_idx}/{total_frames} | "
#               f"Speed: {fps_processing:.1f} fps | "
#               f"ETA: {eta/60:.1f} min")

# end_time = time.time()
# total_time = end_time - start_time

# # -----------------------
# # Save analysis results
# # -----------------------
# analysis_results = {
#     'video_info': {
#         'input_video': INPUT_VIDEO,
#         'output_video': OUTPUT_VIDEO,
#         'fps': fps,
#         'total_frames': frame_idx,
#         'duration_seconds': frame_idx / fps,
#         'resolution': {'width': w, 'height': h}
#     },
#     'processing_info': {
#         'processing_time_seconds': total_time,
#         'processing_fps': frame_idx / total_time,
#         'device': DEVICE
#     },
#     'huddle_events': huddle_events,
#     'movement_tracking': {str(k): v for k, v in movement_log.items()},
#     'config': {
#         'min_chickens_for_huddle': MIN_CHICKENS_FOR_HUDDLE,
#         'huddle_distance_px': HUDDLE_DISTANCE_PX,
#         'movement_threshold_px': MOVEMENT_THRESHOLD_PX,
#         'movement_check_frames': MOVEMENT_CHECK_FRAMES
#     }
# }

# with open(OUTPUT_JSON, 'w') as f:
#     json.dump(analysis_results, f, indent=2)

# # Summary
# print("\n" + "="*60)
# print("PROCESSING COMPLETE")
# print("="*60)
# print(f"Total frames processed: {frame_idx}")
# print(f"Processing time: {total_time:.1f}s ({total_time/60:.1f} minutes)")
# print(f"Average speed: {frame_idx/total_time:.1f} fps")
# print(f"\nHuddle events detected: {len(huddle_events)}")
# for i, event in enumerate(huddle_events, 1):
#     print(f"  Event {i}: {event['start_time']:.1f}s - {event['end_time']:.1f}s")
# print(f"\nChickens tracked: {len(movement_log)}")
# print(f"\nOutput video saved: {OUTPUT_VIDEO}")
# print(f"Analysis results saved: {OUTPUT_JSON}")
# print("="*60)

# cap.release()
# out.release()
# cv2.destroyAllWindows()