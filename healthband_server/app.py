import json
import firebase_admin
from firebase_admin import credentials, db
import datetime
import time
import requests
from flask import Flask, request, jsonify, render_template, redirect, url_for, session
from flask_socketio import SocketIO
from flask_cors import CORS
from fuzzy_logic import fuzzy_inference
from app_head_routes import init_head_routes
from lstm_model import HealthPredictor
import os
import paho.mqtt.client as mqtt
import threading

cred = credentials.Certificate("wristband-spo2-firebase-adminsdk-fbsvc-5c7414f005.json")  # file JSON tải từ Firebase Console
health_predictor = HealthPredictor()
firebase_admin.initialize_app(cred, {
    'databaseURL': 'https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app/'
})

# MQTT Configuration
MQTT_BROKER = "192.168.1.193"  # Local MQTT broker
MQTT_PORT = 1883
MQTT_TOPIC = "healthband/#"  # Subscribe to all healthband topics
MQTT_RECONNECT_DELAY = 5  # seconds

mqtt_status = {
    "connected": False,
    "last_message": None,
    "error": None,
    "last_values": {
        "heart_rate": None,
        "spo2": None,
        "timestamp": None
    }
}

# MQTT Callbacks
def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print("Successfully connected to MQTT broker")
        mqtt_status["connected"] = True
        mqtt_status["error"] = None
        client.subscribe(MQTT_TOPIC)
    else:
        error_messages = {
            1: "Invalid protocol version",
            2: "Invalid client ID",
            3: "Server unavailable",
            4: "Bad username or password",
            5: "Not authorized"
        }
        error = error_messages.get(rc, f"Unknown error (code: {rc})")
        print(f"Failed to connect to MQTT broker: {error}")
        mqtt_status["connected"] = False
        mqtt_status["error"] = error

def on_disconnect(client, userdata, rc):
    print("Disconnected from MQTT broker")
    mqtt_status["connected"] = False
    if rc != 0:
        mqtt_status["error"] = "Unexpected disconnection"

# def on_message(client, userdata, msg):
#     try:
#         print(f"Raw MQTT message received on topic {msg.topic}: {msg.payload}")
#         payload_str = msg.payload.decode()
#         print(f"Decoded payload: {payload_str}")
        
#         # Handle MAX30102 format: "MAX30102: HR: 68 | SpO2: 96"
#         if "MAX30102:" in payload_str:
#             try:
#                 # Parse the HR and SpO2 values
#                 values = payload_str.split("MAX30102:")[1].strip()
#                 hr_part, spo2_part = values.split("|")
#                 heart_rate_value = float(hr_part.split("HR:")[1].strip())
#                 spo2_value = float(spo2_part.split("SpO2:")[1].strip())
#             except Exception as e:
#                 print(f"Error parsing MAX30102 format: {e}")
#                 return
#         else:
#             try:
#                 # Try parsing as JSON as fallback
#                 payload = json.loads(payload_str)
#                 if "spo2" not in payload or "heart_rate" not in payload:
#                     print("Error: Missing spo2 or heart_rate in payload")
#                     return
#                 spo2_value = float(payload["spo2"])
#                 heart_rate_value = float(payload["heart_rate"])
#             except json.JSONDecodeError:
#                 print("Error: Message is neither MAX30102 format nor valid JSON")
#                 return
            
#         # Convert values to float/int if they're strings
#         # spo2_value = float(payload["spo2"])
#         # heart_rate_value = float(payload["heart_rate"])
        
#         # Validate value ranges
#         if not (0 <= spo2_value <= 100) or not (0 <= heart_rate_value <= 250):
#             print(f"Error: Invalid values - SpO2: {spo2_value}, HR: {heart_rate_value}")
#             return
            
#         # Extract user_id from topic (assuming topic format: healthband/sensor/user_id)
#         topic_parts = msg.topic.split('/')
#         if len(topic_parts) < 3:
#             print(f"Error: Invalid topic format: {msg.topic}")
#             return
            
#         user_id = topic_parts[-1]
#         timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        
#         # Process the sensor data
#         status = fuzzy_inference(spo2_value, heart_rate_value)
        
#         # Prepare data for Firebase
#         measurement_data = {
#             "heart_rate": heart_rate_value,
#             "spo2": spo2_value,
#             "timestamp": timestamp,
#             "status": status
#         }
        
#         # Save to Firebase
#         path = f"user/{user_id}/measurement/{timestamp}"
#         ref = db.reference(path)
#         ref.set(measurement_data)
        
#         print(f"Successfully saved to Firebase - Path: {path}")
#         print(f"Saved data: {measurement_data}")
        
#     except json.JSONDecodeError as e:
#         print(f"Error decoding JSON payload: {e}")
#         print(f"Raw payload was: {msg.payload}")
#     except Exception as e:
#         print(f"Error processing MQTT message: {e}")
#         import traceback
#         print(traceback.format_exc())

# ...existing code...

def on_message(client, userdata, msg):
    try:
        payload_str = msg.payload.decode()
        payload = json.loads(payload_str)
        user_id = str(payload.get("user_id", "1"))  # Default to "1" if not present

        # Map user_id "1" to a valid web user (e.g., "user_id_1")
        if user_id == "1":
            mapped_user_id = "user_id_1"
        else:
            mapped_user_id = f"user_id_{user_id}"

        # Get heart rate and SpO2 values
        heart_rate = payload.get("heart_rate", 0)
        spo2 = payload.get("spo2", 0)

        # Generate status using fuzzy logic
        status = fuzzy_inference(spo2, heart_rate)

        # Generate timestamp in YYMMDD_HHMMSS format
        current_time = datetime.datetime.now()
        timestamp = current_time.strftime("%y%m%d_%H%M%S")

        # Prepare data for Firebase
        data = {
            "heart_rate": heart_rate,
            "spo2": spo2,
            "timestamp": timestamp,
            "status": status,
            "name": payload.get("name", "")
        }

        # Write to Firebase under the mapped user
        db.reference(f"user/{mapped_user_id}/measurement").push(data)

        # Optionally, emit to SocketIO for real-time updates
        socketio.emit('new_measurement', {"user_id": mapped_user_id, **data})

    except Exception as e:
        print(f"Error processing MQTT message: {e}")

# ...existing code...

# Initialize MQTT Client
mqtt_client = mqtt.Client()
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

# Start MQTT client in a separate thread
def start_mqtt_client():
    while True:
        try:
            print(f"Attempting to connect to MQTT broker at {MQTT_BROKER}:{MQTT_PORT}")
            mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
            mqtt_client.loop_forever()
        except Exception as e:
            print(f"MQTT connection error: {e}")
            mqtt_status["connected"] = False
            mqtt_status["error"] = str(e)
            time.sleep(MQTT_RECONNECT_DELAY)  # Wait before retrying

# Configure MQTT client
mqtt_client = mqtt.Client(client_id="flask_server", clean_session=True)
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message
mqtt_client.on_disconnect = on_disconnect

# Start MQTT client thread
mqtt_thread = threading.Thread(target=start_mqtt_client, daemon=True)
mqtt_thread.start()

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize head detection routes
head_blueprint = init_head_routes(socketio)
app.register_blueprint(head_blueprint)
app.secret_key = "secret-key-for-demo-only"  # 🔒 Dùng random key thật nếu triển khai thực tế

@app.route('/upload', methods=['POST'])
def upload():
    try:
        data = request.json
        print("Received:", data)
        user_id = data.get('user_id', 'default_user')
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        status = fuzzy_inference(data["spo2"], data["heart_rate"])
        path = f"user/{user_id}/measurement/{timestamp}"
        ref = db.reference(path)
        ref.set({
            "heart_rate": data["heart_rate"],
            "spo2": data["spo2"],
            "timestamp": timestamp,
            "status": status
        })
        return jsonify({"status": "success", "path": path}), 200
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        data = request.get_json()
        username = data.get("username", "").strip()
        password = data.get("password", "").strip()

        # Đọc auth từ Firebase
        firebase_auth_url = "https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app/auth.json"
        response = requests.get(firebase_auth_url)

        if response.status_code != 200:
            return "❌ Không thể kết nối Firebase", 500

        auth_data = response.json()

        # Duyệt qua từng user_id
        for user_id, info in auth_data.items():
            if info.get("username") == username and str(info.get("password")) == password:
                return jsonify({"userId": user_id, "message": "Login successful"}), 200

        return jsonify({"error": "Invalid username or password"}), 401

    return jsonify({"message": "Please use POST request for login"}), 400


@app.route('/dashboard/<user_id>')
def user_dashboard(user_id):
    try:
        # Get data from Firebase
        ref = db.reference(f"user/{user_id}/measurement")
        measurements = ref.get() or {}
        
        # Sort measurements by timestamp
        sorted_measurements = dict(sorted(measurements.items(), key=lambda x: x[0], reverse=True))
        
        # Convert to lists for frontend
        timestamps = list(sorted_measurements.keys())
        spo2_values = [m["spo2"] for m in sorted_measurements.values()]
        hr_values = [m["heart_rate"] for m in sorted_measurements.values()]
        
        # Get the latest measurement
        latest_measurement = next(iter(sorted_measurements.values())) if sorted_measurements else None
        
        return jsonify({
            "userId": user_id,
            "measurement": sorted_measurements,
            "timestamps": timestamps,
            "spo2": spo2_values,
            "hr": hr_values,
            "latest": latest_measurement
        })
    except Exception as e:
        print(f"Error fetching dashboard data: {e}")
        import traceback
        print(traceback.format_exc())
        return jsonify({"error": "Failed to fetch user data"}), 500



@app.route('/predict/<user_id>')
def predict_health(user_id):
    try:
        # Get user's measurements
        firebase_url = f"https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app/user/{user_id}/measurement.json"
        response = requests.get(firebase_url)
        if response.status_code != 200:
            return jsonify({"error": "Failed to fetch user data"}), 500

        measurements = response.json() or {}
        if not measurements:
            return jsonify({"error": "No measurements available for prediction"}), 400

        # Check if model exists and is trained
        model_exists = health_predictor.load_model()
        
        if not model_exists:
            # Train model with all available data
            print("No trained model found. Training with available data...")
            training_success = health_predictor.train_from_firebase_data(measurements)
            if not training_success:
                return jsonify({
                    "error": "Insufficient data to train model",
                    "message": f"Need at least {health_predictor.sequence_length + 1} measurements for training"
                }), 400

        # Get recent measurements for prediction
        sorted_measurements = sorted(measurements.items(), key=lambda x: x[0], reverse=True)
        recent_measurements = sorted_measurements[:health_predictor.sequence_length]

        # Extract SpO2 and heart rate values
        spo2_values = [m[1]['spo2'] for m in recent_measurements][::-1]  # Reverse to get chronological order
        hr_values = [m[1]['heart_rate'] for m in recent_measurements][::-1]

        if len(spo2_values) < health_predictor.sequence_length:
            return jsonify({
                "prediction": None,
                "message": f"Need at least {health_predictor.sequence_length} measurements for prediction"
            })

        # Make prediction
        next_spo2, next_hr = health_predictor.predict_next(spo2_values, hr_values)

        # Health status assessment
        health_status = "Normal"
        if next_spo2 < 95:
            health_status = "Low SpO2 Warning"
        elif next_hr < 60 or next_hr > 100:
            health_status = "Irregular Heart Rate"

        return jsonify({
            "prediction": {
                "spo2": round(next_spo2, 1),
                "heart_rate": round(next_hr, 1),
                "health_status": health_status
            }
        })

    except Exception as e:
        print(f"Prediction error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/train/<user_id>', methods=['POST'])
def train_model(user_id):
    """Train the LSTM model with user's measurement data"""
    try:
        # Get user's measurements
        firebase_url = f"https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app/user/{user_id}/measurement.json"
        response = requests.get(firebase_url)
        if response.status_code != 200:
            return jsonify({"error": "Failed to fetch user data"}), 500

        measurements = response.json() or {}
        if not measurements:
            return jsonify({"error": "No measurements available for training"}), 400

        # Train the model
        training_success = health_predictor.train_from_firebase_data(measurements)
        
        if training_success:
            return jsonify({
                "message": "Model trained successfully",
                "data_points": len(measurements)
            })
        else:
            return jsonify({
                "error": "Training failed - insufficient data",
                "message": f"Need at least {health_predictor.sequence_length + 1} measurements"
            }), 400

    except Exception as e:
        print(f"Training error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/status')
def get_status():
    return jsonify({
        "mqtt": {
            "connected": mqtt_status["connected"],
            "last_message": mqtt_status["last_message"],
            "error": mqtt_status["error"],
            "broker": f"{MQTT_BROKER}:{MQTT_PORT}",
            "topic": MQTT_TOPIC,
            "last_values": mqtt_status["last_values"]
        }
    })

if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)


