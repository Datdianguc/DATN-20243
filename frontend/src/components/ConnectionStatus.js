import React, { useEffect, useState } from 'react';
import '../styles/ConnectionStatus.css';

const ConnectionStatus = () => {
    const [status, setStatus] = useState({
        mqtt: {
            connected: false,
            last_message: null,
            error: null
        }
    });

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const response = await fetch('http://localhost:5000/status');
                const data = await response.json();
                setStatus(data);
            } catch (error) {
                setStatus(prev => ({
                    ...prev,
                    mqtt: {
                        connected: false,
                        error: "Backend server unreachable"
                    }
                }));
            }
        };

        // Check immediately and then every 5 seconds
        checkStatus();
        const interval = setInterval(checkStatus, 5000);
        return () => clearInterval(interval);
    }, []);

    const getStatusIndicator = () => {
        const { mqtt } = status;
        if (mqtt.connected) {
            return (
                <div className="status-indicator connected">
                    <span className="status-dot"></span>
                    Connected to Sensor
                </div>
            );
        } else {
            return (
                <div className="status-indicator disconnected">
                    <span className="status-dot"></span>
                    {mqtt.error || "Disconnected from Sensor"}
                    {mqtt.error && (
                        <div className="error-details">
                            Error: {mqtt.error}
                        </div>
                    )}
                </div>
            );
        }
    };

    return (
        <div className="connection-status">
            {getStatusIndicator()}
        </div>
    );
};

export default ConnectionStatus;
