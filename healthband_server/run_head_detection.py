import cv2
from head_pose_detector import HeadPoseDetector

def main():
    # Initialize camera
    cap = cv2.VideoCapture(0)
    detector = HeadPoseDetector()
    
    if not cap.isOpened():
        print("Error: Could not open camera")
        return
        
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("Error: Could not read frame")
                break
                
            # Process frame for head pose detection
            processed_frame = detector.process_frame(frame)
            
            # Display frame (for debugging)
            cv2.imshow('Head Pose Detection', processed_frame)
            
            # Break loop on 'q' press
            if cv2.waitKey(1) & 0xFF == ord('q'):
                break
                
    except KeyboardInterrupt:
        print("Stopping head pose detection")
    finally:
        cap.release()
        cv2.destroyAllWindows()

if __name__ == "__main__":
    main()
