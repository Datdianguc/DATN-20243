import React from 'react';
import { Line } from 'react-chartjs-2';
import '../styles/PredictionCard.css';

const PredictionCard = ({ currentData, prediction }) => {
    const getMeasurementCount = () => {
        return currentData.spo2 ? currentData.spo2.length : 0;
    };

    const formatTimestamp = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date();
        date.setMinutes(date.getMinutes() + 30); // Prediction for next 30 minutes
        return date.toLocaleTimeString();
    };

    if (!prediction) {
        const measurementCount = getMeasurementCount();
        return (
            <div className="prediction-container">
                <h3>Health Predictions</h3>
                <div className="prediction-message">
                    {measurementCount === 0 ? (
                        "No measurements available yet"
                    ) : (
                        `Need ${10 - measurementCount} more measurements for predictions (minimum 10 required)`
                    )}
                </div>
            </div>
        );
    };

    // Create datasets for prediction trend visualization
    const createPredictionDataset = (data, prediction, label, color) => {
        const lastValues = data.slice(-5); // Get last 5 values
        const timestamps = lastValues.map((_, index) => {
            const date = new Date();
            date.setMinutes(date.getMinutes() - (5 - index) * 30);
            return date.toLocaleTimeString();
        });

        // Add prediction point
        const predictedTime = formatTimestamp();
        timestamps.push(predictedTime);
        const values = [...lastValues, prediction];

        return {
            labels: timestamps,
            datasets: [
                {
                    label: `${label} Trend`,
                    data: values,
                    borderColor: color,
                    backgroundColor: `${color}33`,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }
            ]
        };
    };

    const chartOptions = {
        responsive: true,
        plugins: {
            legend: {
                display: true
            },
            tooltip: {
                mode: 'index',
                intersect: false
            }
        },
        scales: {
            y: {
                beginAtZero: false
            }
        }
    };

    return (
        <div className="prediction-container">
            <h3>Health Predictions</h3>
            <div className="prediction-cards">
                <div className="prediction-card">
                    <h4>SpO₂ Prediction</h4>
                    <div className="prediction-value">
                        <span className="current">Current: {currentData.spo2[currentData.spo2.length - 1]}%</span>
                        <span className="predicted">Predicted: {prediction.spo2}%</span>
                    </div>
                    <div className="prediction-chart">
                        <Line 
                            data={createPredictionDataset(
                                currentData.spo2, 
                                prediction.spo2, 
                                'SpO₂', 
                                '#4285f4'
                            )} 
                            options={chartOptions} 
                        />
                    </div>
                </div>
                <div className="prediction-card">
                    <h4>Heart Rate Prediction</h4>
                    <div className="prediction-value">
                        <span className="current">Current: {currentData.hr[currentData.hr.length - 1]} BPM</span>
                        <span className="predicted">Predicted: {prediction.heart_rate} BPM</span>
                    </div>
                    <div className="prediction-chart">
                        <Line 
                            data={createPredictionDataset(
                                currentData.hr, 
                                prediction.heart_rate, 
                                'Heart Rate', 
                                '#db4437'
                            )} 
                            options={chartOptions} 
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PredictionCard;
