import numpy as np
import torch
import torch.nn as nn
from sklearn.preprocessing import MinMaxScaler
import joblib
import os

class LSTM(nn.Module):
    def __init__(self, input_size=2, hidden_size=64, num_layers=2, output_size=2):
        super(LSTM, self).__init__()
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.lstm = nn.LSTM(input_size, hidden_size, num_layers, batch_first=True)
        self.fc = nn.Sequential(
            nn.Linear(hidden_size, 16),
            nn.ReLU(),
            nn.Linear(16, output_size)
        )

    def forward(self, x):
        h0 = torch.zeros(self.num_layers, x.size(0), self.hidden_size).to(x.device)
        c0 = torch.zeros(self.num_layers, x.size(0), self.hidden_size).to(x.device)
        out, _ = self.lstm(x, (h0, c0))
        out = self.fc(out[:, -1, :])
        return out

class HealthPredictor:
    def __init__(self):
        self.spo2_scaler = MinMaxScaler()
        self.hr_scaler = MinMaxScaler()
        self.sequence_length = 10  # Number of time steps to use for prediction
        self.model = LSTM()
        self.model_path = 'model/health_lstm_model.pth'
        self.spo2_scaler_path = 'model/spo2_scaler.save'
        self.hr_scaler_path = 'model/hr_scaler.save'
        self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

    def prepare_sequences(self, data):
        """Convert data into sequences for LSTM"""
        sequences = []
        for i in range(len(data) - self.sequence_length):
            sequences.append(data[i:(i + self.sequence_length)])
        return np.array(sequences)

    def train(self, spo2_data, hr_data):
        """Train the LSTM model with historical data"""
        # Normalize the data
        spo2_normalized = self.spo2_scaler.fit_transform(np.array(spo2_data).reshape(-1, 1))
        hr_normalized = self.hr_scaler.fit_transform(np.array(hr_data).reshape(-1, 1))
        
        # Combine the data
        combined_data = np.hstack((spo2_normalized, hr_normalized))
        
        # Prepare sequences
        X = self.prepare_sequences(combined_data)
        y = combined_data[self.sequence_length:]
        
        # Convert to PyTorch tensors
        X = torch.FloatTensor(X).to(self.device)
        y = torch.FloatTensor(y).to(self.device)
        
        # Move model to device
        self.model = self.model.to(self.device)
        
        # Training setup
        criterion = nn.MSELoss()
        optimizer = torch.optim.Adam(self.model.parameters())
        
        # Train the model
        self.model.train()
        for epoch in range(50):
            optimizer.zero_grad()
            outputs = self.model(X)
            loss = criterion(outputs, y)
            loss.backward()
            optimizer.step()
        
        # Save the model and scalers
        os.makedirs('model', exist_ok=True)
        torch.save(self.model.state_dict(), self.model_path)
        joblib.dump(self.spo2_scaler, self.spo2_scaler_path)
        joblib.dump(self.hr_scaler, self.hr_scaler_path)

    def predict_next(self, recent_spo2, recent_hr):
        """Predict the next SpO2 and heart rate values"""
        # Normalize the input data
        spo2_normalized = self.spo2_scaler.transform(np.array(recent_spo2).reshape(-1, 1))
        hr_normalized = self.hr_scaler.transform(np.array(recent_hr).reshape(-1, 1))
        
        # Combine and reshape the data
        combined_data = np.hstack((spo2_normalized, hr_normalized))
        input_sequence = combined_data[-self.sequence_length:]
        
        # Convert to PyTorch tensor
        input_tensor = torch.FloatTensor(input_sequence).unsqueeze(0).to(self.device)
        
        # Make prediction
        self.model.eval()
        with torch.no_grad():
            prediction = self.model(input_tensor)
        prediction = prediction.cpu().numpy()
        
        # Denormalize the predictions
        spo2_pred = self.spo2_scaler.inverse_transform(prediction[:, 0].reshape(-1, 1))
        hr_pred = self.hr_scaler.inverse_transform(prediction[:, 1].reshape(-1, 1))
        
        return float(spo2_pred[0, 0]), float(hr_pred[0, 0])

    def load_model(self):
        """Load the trained model and scalers"""
        try:
            if os.path.exists(self.model_path) and os.path.exists(self.spo2_scaler_path) and os.path.exists(self.hr_scaler_path):
                self.model.load_state_dict(torch.load(self.model_path, map_location=self.device))
                self.model = self.model.to(self.device)
                self.spo2_scaler = joblib.load(self.spo2_scaler_path)
                self.hr_scaler = joblib.load(self.hr_scaler_path)
                return True
        except Exception as e:
            print(f"Error loading model: {e}")
        return False

    def train_from_firebase_data(self, measurement_data):
        """Train the model using measurement data from Firebase"""
        if not measurement_data or len(measurement_data) < self.sequence_length + 1:
            print(f"Insufficient data for training. Need at least {self.sequence_length + 1} measurements, got {len(measurement_data) if measurement_data else 0}")
            return False
        
        # Extract SpO2 and heart rate values
        spo2_values = []
        hr_values = []
        
        # Sort by timestamp
        sorted_data = sorted(measurement_data.items(), key=lambda x: int(x[0]))
        
        for timestamp, data in sorted_data:
            if 'spo2' in data and 'heart_rate' in data:
                spo2_values.append(float(data['spo2']))
                hr_values.append(float(data['heart_rate']))
        
        if len(spo2_values) < self.sequence_length + 1:
            print(f"Insufficient valid measurements. Need at least {self.sequence_length + 1}, got {len(spo2_values)}")
            return False
        
        print(f"Training model with {len(spo2_values)} measurements...")
        
        try:
            # Train the model
            self.train(spo2_values, hr_values)
            print("Model training completed successfully!")
            return True
        except Exception as e:
            print(f"Error during training: {e}")
            return False
