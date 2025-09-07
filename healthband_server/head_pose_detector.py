import cv2
import mediapipe as mp
import numpy as np
import time
import requests
from datetime import datetime

class HeadPoseDetector:
    def __init__(self):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
            refine_landmarks=True
        )
        
        # Time tracking for pose threshold
        self.pose_start_time = None
        self.alert_threshold = 10  # seconds
        self.angle_threshold = 30  # degrees
        self.last_alert_time = 0
        self.min_alert_interval = 30  # seconds between alerts
        
    def calculate_pose_angles(self, image):
        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(image_rgb)
        
        if not results.multi_face_landmarks:
            return None, None, None
            
        face_landmarks = results.multi_face_landmarks[0]
        
        # Get nose, left eye, right eye, and other key points
        nose = face_landmarks.landmark[1]
        left_eye = face_landmarks.landmark[33]
        right_eye = face_landmarks.landmark[263]
        mouth_left = face_landmarks.landmark[61]
        mouth_right = face_landmarks.landmark[291]
        
        # Convert to image coordinates
        h, w, _ = image.shape
        nose = np.array([nose.x * w, nose.y * h, nose.z * w])
        left_eye = np.array([left_eye.x * w, left_eye.y * h, left_eye.z * w])
        right_eye = np.array([right_eye.x * w, right_eye.y * h, right_eye.z * w])
        mouth_left = np.array([mouth_left.x * w, mouth_left.y * h, mouth_left.z * w])
        mouth_right = np.array([mouth_right.x * w, mouth_right.y * h, mouth_right.z * w])
        
        # Calculate angles
        roll = self.calculate_roll(left_eye, right_eye)
        pitch = self.calculate_pitch(nose, left_eye, right_eye)
        yaw = self.calculate_yaw(mouth_left, mouth_right, left_eye, right_eye)
        
        return roll, pitch, yaw
        
    def calculate_roll(self, left_eye, right_eye):
        eye_vector = right_eye - left_eye
        angle = np.arctan2(eye_vector[1], eye_vector[0]) * 180 / np.pi
        return angle
        
    def calculate_pitch(self, nose, left_eye, right_eye):
        eye_center = (left_eye + right_eye) / 2
        nose_vector = nose - eye_center
        angle = np.arctan2(nose_vector[1], nose_vector[2]) * 180 / np.pi
        return angle
        
    def calculate_yaw(self, mouth_left, mouth_right, left_eye, right_eye):
        face_normal = np.cross(right_eye - left_eye, mouth_right - mouth_left)
        angle = np.arctan2(face_normal[0], face_normal[2]) * 180 / np.pi
        return angle
        
    def check_pose_alert(self, roll, pitch, yaw):
        current_time = time.time()
        
        # Check if any angle exceeds threshold
        if abs(roll) > self.angle_threshold or \
           abs(pitch) > self.angle_threshold or \
           abs(yaw) > self.angle_threshold:
            
            if self.pose_start_time is None:
                self.pose_start_time = current_time
            elif current_time - self.pose_start_time >= self.alert_threshold:
                # Check if enough time has passed since last alert
                if current_time - self.last_alert_time >= self.min_alert_interval:
                    self.last_alert_time = current_time
                    return True
        else:
            self.pose_start_time = None
            
        return False
        
    def send_alert(self):
        try:
            alert_data = {
                'alert_type': 'head_pose',
                'message': 'Head pose exceeds safe angle for extended period',
                'timestamp': datetime.now().isoformat()
            }
            
            # Send alert to server
            response = requests.post(
                'http://localhost:5000/head_alert',
                json=alert_data
            )
            
            if response.status_code != 200:
                print(f"Failed to send alert: {response.text}")
                
        except Exception as e:
            print(f"Error sending alert: {str(e)}")
            
    def process_frame(self, frame):
        angles = self.calculate_pose_angles(frame)
        if angles[0] is not None:  # If face was detected
            roll, pitch, yaw = angles
            if self.check_pose_alert(roll, pitch, yaw):
                self.send_alert()
        return frame
