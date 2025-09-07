import React, { useEffect, useState } from 'react';
import { getDashboardData, getPrediction, trainModel } from '../services/api';
import socketService from '../services/socket';
import MeasurementTable from './MeasurementTable';
import PredictionCard from './PredictionCard';
import RealTimeData from './RealTimeData';
import ConnectionStatus from './ConnectionStatus';
import HeadAlert from './HeadAlert';
import '../styles/Dashboard.css';

const Dashboard = ({ onLogout }) => {
    const [data, setData] = useState({ measurement: {} });
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isTraining, setIsTraining] = useState(false);

    const handleTrainModel = async () => {
        try {
            setIsTraining(true);
            const result = await trainModel("user_id_1");
            alert(`Model training successful! Trained with ${result.data_points} data points.`);
            
            // Refresh prediction after training
            const predictionData = await getPrediction("user_id_1");
            setPrediction(predictionData);
        } catch (err) {
            alert(`Training failed: ${err.message}`);
        } finally {
            setIsTraining(false);
        }
    };

    useEffect(() => {
        let isSubscribed = true;

        const fetchData = async () => {
            try {
                setLoading(true);

                // Always fetch dashboard data for user "user_id_1"
                const dashboardData = await getDashboardData("user_id_1");
                if (isSubscribed) {
                    setData(dashboardData);
                    
                    // Fetch prediction if measurements exist
                    if (dashboardData.measurement && Object.keys(dashboardData.measurement).length > 0) {
                        try {
                            const predictionData = await getPrediction("user_id_1");
                            if (isSubscribed) {
                                setPrediction(predictionData);
                            }
                        } catch (predErr) {
                            console.log('Prediction not available:', predErr);
                            // Don't set error, just keep prediction as null
                        }
                    }
                }
            } catch (err) {
                if (isSubscribed) {
                    console.error('Error loading dashboard data:', err);
                    setError('Failed to load dashboard data');
                }
            } finally {
                if (isSubscribed) {
                    setLoading(false);
                }
            }
        };

        // Load initial data
        fetchData();

        // Setup socket connection for real-time updates
        try {
            const socket = socketService.connectSocket();
            
            socket.on('connect', () => {
                console.log('Connected to server');
                setIsConnected(true);
            });

            socket.on('disconnect', () => {
                console.log('Disconnected from server');
                setIsConnected(false);
            });

            socket.on('new_measurement', (newData) => {
                console.log('New measurement received:', newData);
                if (isSubscribed && newData && newData.user_id === "user_id_1") {
                    // Generate timestamp in YYMMDD_HHMMSS format
                    const now = new Date();
                    const timestamp = now.getFullYear().toString().slice(2) +
                        (now.getMonth() + 1).toString().padStart(2, '0') +
                        now.getDate().toString().padStart(2, '0') + '_' +
                        now.getHours().toString().padStart(2, '0') +
                        now.getMinutes().toString().padStart(2, '0') +
                        now.getSeconds().toString().padStart(2, '0');

                    setData(prevData => ({
                        ...prevData,
                        measurement: {
                            ...prevData.measurement,
                            [timestamp]: {
                                heart_rate: newData.heart_rate,
                                spo2: newData.spo2,
                                timestamp: timestamp,
                                status: newData.status
                            }
                        }
                    }));
                }
            });
        } catch (socketError) {
            console.error('Socket connection error:', socketError);
            // Continue without socket connection
        }

        return () => {
            isSubscribed = false;
            try {
                socketService.disconnectSocket();
            } catch (err) {
                console.error('Error disconnecting socket:', err);
            }
        };
    }, []);

    if (loading) {
        return <div className="loading">Loading your health dashboard...</div>;
    }

    if (error) {
        return <div className="error">{error}</div>;
    }

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <h1>Health Dashboard</h1>
                <div className="header-buttons">
                    <button 
                        onClick={handleTrainModel} 
                        disabled={isTraining}
                        className="train-btn"
                    >
                        {isTraining ? 'Training...' : 'Train Model'}
                    </button>
                    <button onClick={onLogout} className="logout-btn">Logout</button>
                </div>
            </div>

            <div className="dashboard-content">
                {/* Connection Status */}
                <ConnectionStatus />

                {/* Head Alert */}
                <HeadAlert />

                {/* Real-time Data (only show if connected and new data) */}
                {isConnected && Object.keys(data.measurement || {}).length > 0 && (
                    <div className="section">
                        <h2>Real-Time Monitoring</h2>
                        <RealTimeData latestData={data.measurement[Object.keys(data.measurement).pop()]} />
                    </div>
                )}

                {/* Measurement History Table */}
                <div className="section">
                    <h2>Measurement History</h2>
                    <MeasurementTable measurements={data.measurement || {}} />
                </div>

                {/* Health Prediction */}
                {prediction && (
                    <div className="section">
                        <h2>Health Prediction</h2>
                        <PredictionCard prediction={prediction} />
                    </div>
                )}

                {/* Show message if no data available */}
                {Object.keys(data.measurement || {}).length === 0 && (
                    <div className="no-data">
                        <p>No measurement data available yet. Start measuring to see your health data!</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
