"""
Complete License Plate Recognition System
Detects vehicles and license plates in video, tracks them, and recognizes plate numbers
"""

import cv2
import numpy as np
import pandas as pd
from ultralytics import YOLO
import easyocr
from pathlib import Path
import string
from scipy.interpolate import interp1d

# ==================== CONFIGURATION ====================
VIDEO_PATH = 'sample.mp4'
OUTPUT_VIDEO = 'output_annotated.mp4'
OUTPUT_CSV = 'detections.csv'
OUTPUT_CSV_INTERPOLATED = 'detections_interpolated.csv'

# Model paths
VEHICLE_MODEL = 'yolov8n.pt'  # COCO pretrained
LICENSE_PLATE_MODEL = 'license_plate_detector.pt'  # Your custom model

# Vehicle classes from COCO dataset
VEHICLE_CLASSES = [2, 3, 5, 7]  # car, motorcycle, bus, truck

# ==================== OCR SETUP ====================
reader = easyocr.Reader(['en'], gpu=False)  # Set gpu=False if no GPU

# Character mappings for common OCR mistakes
CHAR_TO_INT = {'O': '0', 'I': '1', 'J': '3', 'A': '4', 'G': '6', 'S': '5'}
INT_TO_CHAR = {'0': 'O', '1': 'I', '3': 'J', '4': 'A', '6': 'G', '5': 'S'}


# ==================== UTILITY FUNCTIONS ====================
class SimpleTracker:
    """Simple IoU-based tracker for vehicles"""
    def __init__(self, max_age=30, min_hits=3, iou_threshold=0.3):
        self.max_age = max_age
        self.min_hits = min_hits
        self.iou_threshold = iou_threshold
        self.tracks = []
        self.next_id = 1
        
    def update(self, detections):
        """Update tracks with new detections"""
        if len(detections) == 0:
            # Age existing tracks
            for track in self.tracks:
                track['age'] += 1
            self.tracks = [t for t in self.tracks if t['age'] < self.max_age]
            return np.array([[*t['bbox'], t['id']] for t in self.tracks if t['hits'] >= self.min_hits])
        
        # Match detections to existing tracks
        if len(self.tracks) > 0:
            matched, unmatched_dets, unmatched_tracks = self._match(detections)
            
            # Update matched tracks
            for det_idx, track_idx in matched:
                self.tracks[track_idx]['bbox'] = detections[det_idx][:4]
                self.tracks[track_idx]['age'] = 0
                self.tracks[track_idx]['hits'] += 1
            
            # Create new tracks for unmatched detections
            for det_idx in unmatched_dets:
                self.tracks.append({
                    'bbox': detections[det_idx][:4],
                    'id': self.next_id,
                    'age': 0,
                    'hits': 1
                })
                self.next_id += 1
            
            # Age unmatched tracks
            for track_idx in unmatched_tracks:
                self.tracks[track_idx]['age'] += 1
        else:
            # Initialize tracks
            for det in detections:
                self.tracks.append({
                    'bbox': det[:4],
                    'id': self.next_id,
                    'age': 0,
                    'hits': 1
                })
                self.next_id += 1
        
        # Remove old tracks
        self.tracks = [t for t in self.tracks if t['age'] < self.max_age]
        
        # Return active tracks
        return np.array([[*t['bbox'], t['id']] for t in self.tracks if t['hits'] >= self.min_hits])
    
    def _match(self, detections):
        """Match detections to tracks using IoU"""
        iou_matrix = np.zeros((len(detections), len(self.tracks)))
        
        for d, det in enumerate(detections):
            for t, track in enumerate(self.tracks):
                iou_matrix[d, t] = self._iou(det[:4], track['bbox'])
        
        matched_indices = []
        unmatched_detections = list(range(len(detections)))
        unmatched_tracks = list(range(len(self.tracks)))
        
        # Greedy matching
        while iou_matrix.size > 0 and iou_matrix.max() > self.iou_threshold:
            max_idx = np.unravel_index(iou_matrix.argmax(), iou_matrix.shape)
            matched_indices.append(max_idx)
            
            unmatched_detections.remove(max_idx[0])
            unmatched_tracks.remove(max_idx[1])
            
            iou_matrix[max_idx[0], :] = 0
            iou_matrix[:, max_idx[1]] = 0
        
        return matched_indices, unmatched_detections, unmatched_tracks
    
    @staticmethod
    def _iou(bbox1, bbox2):
        """Calculate IoU between two bounding boxes"""
        x1 = max(bbox1[0], bbox2[0])
        y1 = max(bbox1[1], bbox2[1])
        x2 = min(bbox1[2], bbox2[2])
        y2 = min(bbox1[3], bbox2[3])
        
        intersection = max(0, x2 - x1) * max(0, y2 - y1)
        area1 = (bbox1[2] - bbox1[0]) * (bbox1[3] - bbox1[1])
        area2 = (bbox2[2] - bbox2[0]) * (bbox2[3] - bbox2[1])
        union = area1 + area2 - intersection
        
        return intersection / union if union > 0 else 0


def license_complies_format(text):
    """Check if license plate matches expected format (AA00AAA)"""
    if len(text) != 7:
        return False
    
    checks = [
        text[0] in string.ascii_uppercase or text[0] in INT_TO_CHAR.keys(),
        text[1] in string.ascii_uppercase or text[1] in INT_TO_CHAR.keys(),
        text[2] in string.digits or text[2] in CHAR_TO_INT.keys(),
        text[3] in string.digits or text[3] in CHAR_TO_INT.keys(),
        text[4] in string.ascii_uppercase or text[4] in INT_TO_CHAR.keys(),
        text[5] in string.ascii_uppercase or text[5] in INT_TO_CHAR.keys(),
        text[6] in string.ascii_uppercase or text[6] in INT_TO_CHAR.keys()
    ]
    
    return all(checks)


def format_license(text):
    """Format license plate using character mappings"""
    mapping = {
        0: INT_TO_CHAR, 1: INT_TO_CHAR, 
        2: CHAR_TO_INT, 3: CHAR_TO_INT,
        4: INT_TO_CHAR, 5: INT_TO_CHAR, 6: INT_TO_CHAR
    }
    
    formatted = ''
    for i, char in enumerate(text):
        if char in mapping[i]:
            formatted += mapping[i][char]
        else:
            formatted += char
    
    return formatted


def read_license_plate(image):
    """Read license plate text using OCR"""
    detections = reader.readtext(image)
    
    for detection in detections:
        bbox, text, score = detection
        text = text.upper().replace(' ', '').replace('-', '').replace('.', '')
        
        if license_complies_format(text):
            return format_license(text), score
    
    return None, None


def get_vehicle_for_plate(plate_bbox, vehicle_tracks):
    """Find which vehicle contains this license plate"""
    px1, py1, px2, py2 = plate_bbox[:4]
    
    for track in vehicle_tracks:
        vx1, vy1, vx2, vy2, vid = track
        
        # Check if plate is inside vehicle bbox
        if px1 > vx1 and py1 > vy1 and px2 < vx2 and py2 < vy2:
            return track
    
    return None


def draw_border(img, top_left, bottom_right, color=(0, 255, 0), thickness=8):
    """Draw decorative border around bounding box"""
    x1, y1 = top_left
    x2, y2 = bottom_right
    line_length = 40
    
    # Top-left
    cv2.line(img, (x1, y1), (x1, y1 + line_length), color, thickness)
    cv2.line(img, (x1, y1), (x1 + line_length, y1), color, thickness)
    
    # Bottom-left
    cv2.line(img, (x1, y2), (x1, y2 - line_length), color, thickness)
    cv2.line(img, (x1, y2), (x1 + line_length, y2), color, thickness)
    
    # Top-right
    cv2.line(img, (x2, y1), (x2 - line_length, y1), color, thickness)
    cv2.line(img, (x2, y1), (x2, y1 + line_length), color, thickness)
    
    # Bottom-right
    cv2.line(img, (x2, y2), (x2, y2 - line_length), color, thickness)
    cv2.line(img, (x2, y2), (x2 - line_length, y2), color, thickness)


def interpolate_detections(df):
    """Interpolate missing frames for smoother tracking"""
    interpolated = []
    
    for car_id in df['car_id'].unique():
        car_data = df[df['car_id'] == car_id].sort_values('frame_nmr')
        
        frames = car_data['frame_nmr'].values
        car_bboxes = np.array([eval(x) for x in car_data['car_bbox'].values])
        plate_bboxes = np.array([eval(x) for x in car_data['license_plate_bbox'].values])
        
        frame_start, frame_end = frames[0], frames[-1]
        all_frames = np.arange(frame_start, frame_end + 1)
        
        # Interpolate bounding boxes
        if len(frames) > 1:
            car_interp = interp1d(frames, car_bboxes, axis=0, kind='linear', 
                                 fill_value='extrapolate')
            plate_interp = interp1d(frames, plate_bboxes, axis=0, kind='linear',
                                   fill_value='extrapolate')
            
            car_bboxes_all = car_interp(all_frames)
            plate_bboxes_all = plate_interp(all_frames)
        else:
            car_bboxes_all = np.repeat(car_bboxes, len(all_frames), axis=0)
            plate_bboxes_all = np.repeat(plate_bboxes, len(all_frames), axis=0)
        
        # Get best license plate reading
        best_idx = car_data['license_number_score'].idxmax()
        best_plate = car_data.loc[best_idx, 'license_number']
        
        for i, frame in enumerate(all_frames):
            interpolated.append({
                'frame_nmr': frame,
                'car_id': car_id,
                'car_bbox': list(car_bboxes_all[i]),
                'license_plate_bbox': list(plate_bboxes_all[i]),
                'license_number': best_plate,
                'license_number_score': car_data.loc[best_idx, 'license_number_score']
            })
    
    return pd.DataFrame(interpolated)


# ==================== MAIN PROCESSING ====================
def process_video():
    """Main video processing pipeline"""
    print("Loading models...")
    vehicle_model = YOLO(VEHICLE_MODEL)
    plate_model = YOLO(LICENSE_PLATE_MODEL)
    
    print("Opening video...")
    cap = cv2.VideoCapture(VIDEO_PATH)
    if not cap.isOpened():
        raise ValueError(f"Could not open video: {VIDEO_PATH}")
    
    # Video properties
    fps = int(cap.get(cv2.CAP_PROP_FPS))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    print(f"Video: {width}x{height} @ {fps}fps, {total_frames} frames")
    
    # Initialize tracker
    tracker = SimpleTracker()
    
    # Storage for results
    detections_list = []
    
    print("Processing frames...")
    frame_nmr = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        if frame_nmr % 30 == 0:
            print(f"Processing frame {frame_nmr}/{total_frames}")
        
        # Detect vehicles
        vehicle_results = vehicle_model(frame, verbose=False)[0]
        vehicle_detections = []
        
        for detection in vehicle_results.boxes.data.tolist():
            x1, y1, x2, y2, score, class_id = detection
            if int(class_id) in VEHICLE_CLASSES and score > 0.3:
                vehicle_detections.append([x1, y1, x2, y2, score])
        
        # Track vehicles
        vehicle_tracks = tracker.update(np.array(vehicle_detections))
        
        # Detect license plates
        plate_results = plate_model(frame, verbose=False)[0]
        
        for plate_detection in plate_results.boxes.data.tolist():
            px1, py1, px2, py2, plate_score, class_id = plate_detection
            
            if plate_score < 0.3:
                continue
            
            # Find associated vehicle
            vehicle = get_vehicle_for_plate([px1, py1, px2, py2], vehicle_tracks)
            
            if vehicle is not None:
                vx1, vy1, vx2, vy2, car_id = vehicle
                
                # Crop and process license plate
                plate_crop = frame[int(py1):int(py2), int(px1):int(px2)]
                
                if plate_crop.size == 0:
                    continue
                
                # Preprocessing
                plate_gray = cv2.cvtColor(plate_crop, cv2.COLOR_BGR2GRAY)
                plate_gray = cv2.bilateralFilter(plate_gray, 11, 17, 17)
                _, plate_thresh = cv2.threshold(plate_gray, 0, 255, 
                                               cv2.THRESH_BINARY + cv2.THRESH_OTSU)
                
                # OCR
                plate_text, text_score = read_license_plate(plate_thresh)
                
                if plate_text is not None and text_score > 0.4:
                    detections_list.append({
                        'frame_nmr': frame_nmr,
                        'car_id': int(car_id),
                        'car_bbox': [vx1, vy1, vx2, vy2],
                        'license_plate_bbox': [px1, py1, px2, py2],
                        'license_plate_bbox_score': plate_score,
                        'license_number': plate_text,
                        'license_number_score': text_score
                    })
        
        frame_nmr += 1
    
    cap.release()
    
    # Save raw detections
    print(f"\nSaving raw detections to {OUTPUT_CSV}...")
    df = pd.DataFrame(detections_list)
    df.to_csv(OUTPUT_CSV, index=False)
    
    print(f"Detected {len(df)} license plates across {df['car_id'].nunique()} vehicles")
    
    # Interpolate for smoother visualization
    if len(df) > 0:
        print("Interpolating detections...")
        df_interpolated = interpolate_detections(df)
        df_interpolated.to_csv(OUTPUT_CSV_INTERPOLATED, index=False)
        print(f"Saved interpolated data to {OUTPUT_CSV_INTERPOLATED}")
    
    print("\nDone!")


def visualize_results():
    """Create annotated video with detections"""
    print("\nCreating annotated video...")
    
    # Load interpolated results
    df = pd.read_csv(OUTPUT_CSV_INTERPOLATED)
    
    # Open video
    cap = cv2.VideoCapture(VIDEO_PATH)
    fps = int(cap.get(cv2.CAP_PROP_FPS))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    
    # Create video writer
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(OUTPUT_VIDEO, fourcc, fps, (width, height))
    
    # Get best plate image for each car
    plate_images = {}
    for car_id in df['car_id'].unique():
        car_data = df[df['car_id'] == car_id]
        best_idx = car_data['license_number_score'].idxmax()
        best_frame = car_data.loc[best_idx, 'frame_nmr']
        best_bbox = eval(car_data.loc[best_idx, 'license_plate_bbox'])
        
        cap.set(cv2.CAP_PROP_POS_FRAMES, best_frame)
        ret, frame = cap.read()
        
        if ret:
            x1, y1, x2, y2 = [int(v) for v in best_bbox]
            plate_crop = frame[y1:y2, x1:x2]
            
            # Resize for display
            if plate_crop.size > 0:
                h, w = plate_crop.shape[:2]
                new_h = 80
                new_w = int(w * new_h / h)
                plate_images[car_id] = cv2.resize(plate_crop, (new_w, new_h))
    
    # Process video
    cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
    frame_nmr = 0
    
    while True:
        ret, frame = cap.read()
        if not ret:
            break
        
        frame_data = df[df['frame_nmr'] == frame_nmr]
        
        for _, row in frame_data.iterrows():
            car_bbox = eval(row['car_bbox'])
            plate_bbox = eval(row['license_plate_bbox'])
            plate_text = row['license_number']
            car_id = row['car_id']
            
            # Draw vehicle
            vx1, vy1, vx2, vy2 = [int(v) for v in car_bbox]
            draw_border(frame, (vx1, vy1), (vx2, vy2), (0, 255, 0), 6)
            
            # Draw license plate
            px1, py1, px2, py2 = [int(v) for v in plate_bbox]
            cv2.rectangle(frame, (px1, py1), (px2, py2), (0, 0, 255), 3)
            
            # Display plate image and text
            if car_id in plate_images:
                plate_img = plate_images[car_id]
                h, w = plate_img.shape[:2]
                
                # Position above vehicle
                y_pos = max(50, vy1 - h - 60)
                x_pos = max(0, min(width - w, int((vx1 + vx2 - w) / 2)))
                
                # White background for text
                cv2.rectangle(frame, (x_pos, y_pos - 35), 
                            (x_pos + w, y_pos), (255, 255, 255), -1)
                
                # Plate text
                cv2.putText(frame, plate_text, (x_pos + 5, y_pos - 10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 0), 2)
                
                # Plate image
                try:
                    frame[y_pos:y_pos+h, x_pos:x_pos+w] = plate_img
                except:
                    pass
        
        out.write(frame)
        frame_nmr += 1
        
        if frame_nmr % 30 == 0:
            print(f"Annotating frame {frame_nmr}")
    
    cap.release()
    out.release()
    
    print(f"Saved annotated video to {OUTPUT_VIDEO}")


if __name__ == "__main__":
    # Process video and detect plates
    process_video()
    
    # Create visualization (optional)
    visualize_results()