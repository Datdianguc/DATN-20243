import cv2
import mediapipe as mp
import numpy as np
import time
from threading import Thread
import firebase_admin
from firebase_admin import db
import requests

class HeadPoseDetector:
    def __init__(self, alert_threshold_angle=30, alert_threshold_time=10):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        self.alert_threshold_angle = alert_threshold_angle
        self.alert_threshold_time = alert_threshold_time
        self.start_time = None
        self.is_head_down = False
        self.flask_server_url = "http://localhost:5000/head_alert"  # Update with your Flask server URL

    def get_head_pose(self, image):
        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(image_rgb)
        
        if results.multi_face_landmarks:
            face_landmarks = results.multi_face_landmarks[0]
            
            # Get nose tip and forehead points
            nose = face_landmarks.landmark[1]
            forehead = face_landmarks.landmark[10]
            
            # Calculate head angle
            dy = forehead.y - nose.y
            dx = forehead.x - nose.x
            angle = np.degrees(np.arctan2(dy, dx))
            
            return abs(angle)
        return None

    def check_head_position(self, angle):
        if angle is None:
            return
            
        if angle > self.alert_threshold_angle:
            if not self.is_head_down:
                self.start_time = time.time()
                self.is_head_down = True
            elif time.time() - self.start_time >= self.alert_threshold_time:
                self.send_alert("Head down detected for extended period!")
                self.is_head_down = False  # Reset after sending alert
        else:
            self.is_head_down = False
            self.start_time = None

    def send_alert(self, message):
        # Send alert to Flask server
        try:
            payload = {
                "alert_type": "head_position",
                "message": message,
                "timestamp": time.time()
            }
            response = requests.post(self.flask_server_url, json=payload)
            if response.status_code != 200:
                print(f"Failed to send alert to server: {response.status_code}")
        except Exception as e:
            print(f"Error sending alert: {str(e)}")

    def start_detection(self):
        cap = cv2.VideoCapture(0)
        
        while cap.isOpened():
            success, image = cap.read()
            if not success:
                continue

            angle = self.get_head_pose(image)
            self.check_head_position(angle)

            if angle is not None:
                # Draw angle on image
                cv2.putText(image, f"Head angle: {angle:.2f}", (10, 30),
                           cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)

            cv2.imshow('Head Pose Detection', image)
            if cv2.waitKey(1) & 0xFF == ord('q'):
                break

        cap.release()
        cv2.destroyAllWindows()

def main():
    detector = HeadPoseDetector()
    detector.start_detection()

if __name__ == "__main__":
    main()
