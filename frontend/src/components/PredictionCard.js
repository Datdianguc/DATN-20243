import React from 'react';
import '../styles/PredictionCard.css';

const PredictionCard = ({ prediction }) => {
    if (!prediction) {
        return (
            <div className="prediction-container">
                <h3>Health Predictions</h3>
                <div className="prediction-message">
                    No prediction data available yet. More measurements needed.
                </div>
            </div>
        );
    }

    // Handle different prediction data structures
    const renderPrediction = () => {
        if (typeof prediction === 'string') {
            return <div className="prediction-text">{prediction}</div>;
        }

        if (typeof prediction === 'object') {
            return (
                <div className="prediction-details">
                    {prediction.spo2 && (
                        <div className="prediction-item">
                            <label>SpO₂ Prediction:</label>
                            <span>{prediction.spo2}%</span>
                        </div>
                    )}
                    {prediction.heart_rate && (
                        <div className="prediction-item">
                            <label>Heart Rate Prediction:</label>
                            <span>{prediction.heart_rate} BPM</span>
                        </div>
                    )}
                    {prediction.health_status && (
                        <div className="prediction-item">
                            <label>Health Status:</label>
                            <span>{prediction.health_status}</span>
                        </div>
                    )}
                    {/* Fallback: show raw prediction data */}
                    {!prediction.spo2 && !prediction.heart_rate && !prediction.health_status && (
                        <div className="prediction-raw">
                            <pre>{JSON.stringify(prediction, null, 2)}</pre>
                        </div>
                    )}
                </div>
            );
        }

        return <div className="prediction-text">Invalid prediction data</div>;
    };

    return (
        <div className="prediction-container">
            <h3>Health Predictions</h3>
            <div className="prediction-content">
                {renderPrediction()}
            </div>
        </div>
    );
};

export default PredictionCard;
