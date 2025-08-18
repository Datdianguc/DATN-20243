import React from 'react';
import '../styles/RealTimeData.css';

const RealTimeData = ({ latestData }) => {
    if (!latestData) {
        return (
            <div className="realtime-container">
                <h3>Real-time Measurements</h3>
                <div className="no-data-message">
                    Waiting for sensor data...
                </div>
            </div>
        );
    }

    const getStatusColor = (status) => {
        if (status?.includes('Severe')) return '#dc3545';
        if (status?.includes('Moderate')) return '#fd7e14';
        return '#28a745';
    };

    const getSpO2Class = (value) => {
        if (value >= 95) return 'normal';
        if (value >= 90) return 'warning';
        return 'danger';
    };

    const getHRClass = (value) => {
        if (value >= 60 && value <= 100) return 'normal';
        if (value >= 50 && value <= 110) return 'warning';
        return 'danger';
    };

    return (
        <div className="realtime-container">
            <h3>Real-time Measurements</h3>
            <div className="realtime-grid">
                <div className="measurement-box">
                    <div className="measurement-label">SpO₂</div>
                    <div className={`measurement-value ${getSpO2Class(latestData.spo2)}`}>
                        {latestData.spo2}%
                    </div>
                </div>
                <div className="measurement-box">
                    <div className="measurement-label">Heart Rate</div>
                    <div className={`measurement-value ${getHRClass(latestData.heart_rate)}`}>
                        {latestData.heart_rate} BPM
                    </div>
                </div>
                <div className="measurement-box full-width">
                    <div className="measurement-label">Status</div>
                    <div 
                        className="measurement-value"
                        style={{ color: getStatusColor(latestData.status) }}
                    >
                        {latestData.status}
                    </div>
                </div>
                <div className="measurement-box full-width">
                    <div className="measurement-label">Last Updated</div>
                    <div className="measurement-timestamp">
                        {new Date().toLocaleTimeString()}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RealTimeData;
