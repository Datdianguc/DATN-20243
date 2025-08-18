from flask import Blueprint, jsonify, request
from flask_socketio import emit
from firebase_admin import db
import time

head_routes = Blueprint('head_routes', __name__)
socketio = None

def init_socketio(socket):
    global socketio
    socketio = socket

@head_routes.route('/head_alert', methods=['POST'])
def head_alert():
    try:
        if not socketio:
            return jsonify({'error': 'Socket.IO not initialized'}), 500
            
        data = request.json
        if not all(k in data for k in ['alert_type', 'message', 'timestamp']):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Save alert to Firebase
        ref = db.reference('alerts')
        alert_data = {
            'type': data['alert_type'],
            'message': data['message'],
            'timestamp': data['timestamp'],
            'acknowledged': False
        }
        alert_ref = ref.push(alert_data)
        alert_data['id'] = alert_ref.key  # Add the Firebase key as id
        
        # Emit alert through socket for real-time updates
        socketio.emit('head_alert', alert_data)
        
        return jsonify({'status': 'success', 'alert_id': alert_ref.key}), 200
    except Exception as e:
        print(f"Error in head_alert: {str(e)}")
        return jsonify({'error': str(e)}), 500

def register_socket_events(socketio):
    @socketio.on('acknowledge_alert')
    def acknowledge_alert(data):
        try:
            if 'alert_id' not in data:
                emit('error', {'message': 'Missing alert_id'})
                return

            alert_id = data['alert_id']
            ref = db.reference(f'alerts/{alert_id}')
            
            # Check if alert exists
            alert = ref.get()
            if not alert:
                emit('error', {'message': 'Alert not found'})
                return
                
            ref.update({'acknowledged': True})
            emit('alert_acknowledged', {'alert_id': alert_id}, broadcast=True)
        except Exception as e:
            print(f"Error acknowledging alert: {str(e)}")
            emit('error', {'message': 'Failed to acknowledge alert'})

def init_head_routes(socket_io):
    init_socketio(socket_io)
    register_socket_events(socket_io)
    return head_routes
