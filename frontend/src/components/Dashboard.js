import React, { useEffect, useState, useCallback } from 'react';
import { getDashboardData, getPrediction } from '../services/api';
import { Line } from 'react-chartjs-2';
import MeasurementTable from './MeasurementTable';
import PredictionCard from './PredictionCard';
import RealTimeData from './RealTimeData';
import ConnectionStatus from './ConnectionStatus';
import HeadAlert from './HeadAlert';
import '../styles/Dashboard.css';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    TimeScale
} from 'chart.js';
import 'chartjs-adapter-date-fns';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    TimeScale
);

const Dashboard = ({ userId, onLogout }) => {
    const [data, setData] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let isSubscribed = true;
        
        const fetchData = async () => {
            try {
                // First get dashboard data
                const dashboardData = await getDashboardData(userId);
                if (isSubscribed) {
                    setData(dashboardData);

                    // Then try to get prediction if we have measurements
                    if (Object.keys(dashboardData.measurement || {}).length > 0) {
                        try {
                            const predictionData = await getPrediction(userId);
                            if (isSubscribed) {
                                setPrediction(predictionData.prediction);
                            }
                        } catch (predErr) {
                            console.log('Prediction not available yet:', predErr);
                            // Don't set error state, just clear prediction
                            if (isSubscribed) {
                                setPrediction(null);
                            }
                        }
                    }
                }
            } catch (err) {
                if (isSubscribed) {
                    setError('Failed to load dashboard data');
                }
            }
        };

        fetchData();
        // Refresh data every 30 seconds
        const interval = setInterval(fetchData, 30000);
        
        return () => {
            isSubscribed = false;
            clearInterval(interval);
        };
    }, [userId]);

    const validateData = useCallback((data) => {
        if (!data) return false;
        
        // Validate SpO2
        const validSpO2 = data.spo2?.every(value => 
            typeof value === 'number' && value >= 0 && value <= 100
        );
        
        // Validate Heart Rate
        const validHR = data.hr?.every(value => 
            typeof value === 'number' && value >= 0 && value <= 250
        );
        
        // Validate timestamps
        const validTimestamps = Array.isArray(data.timestamps) && 
            data.timestamps.length === data.spo2?.length &&
            data.timestamps.length === data.hr?.length;
            
        return validSpO2 && validHR && validTimestamps;
    }, []);

    useEffect(() => {
        if (data && !validateData(data)) {
            setError('Invalid data received from server');
        }
    }, [data, validateData]);

    if (error) return <div className="error">{error}</div>;
    if (!data) return <div>Loading...</div>;

    const chartOptions = {
        responsive: true,
        scales: {
            x: {
                type: 'time',
                time: {
                    unit: 'minute'
                }
            },
            y: {
                beginAtZero: true
            }
        }
    };

    const spo2Data = {
        labels: data.timestamps,
        datasets: [{
            label: 'SpO2',
            data: data.spo2,
            borderColor: 'rgb(75, 192, 192)',
            tension: 0.1
        }]
    };

    const hrData = {
        labels: data.timestamps,
        datasets: [{
            label: 'Heart Rate',
            data: data.hr,
            borderColor: 'rgb(255, 99, 132)',
            tension: 0.1
        }]
    };

    return (
        <div className="dashboard">
            {/* Status indicators container - top left */}
            <div className="status-indicators">
                <ConnectionStatus />
            </div>
            
            <div className="dashboard-header">
                <h1>Health Dashboard</h1>
            </div>

            <div className="dashboard-content">
                <RealTimeData latestData={data?.latest} />
                
                <div className="charts-container">
                    <div className="chart">
                        <h2>SpO2 Levels</h2>
                        <Line data={spo2Data} options={chartOptions} />
                    </div>
                    <div className="chart">
                        <h2>Heart Rate</h2>
                        <Line data={hrData} options={chartOptions} />
                    </div>
                </div>
                {prediction && data && (
                    <PredictionCard 
                        currentData={{
                            spo2: data.spo2,
                            hr: data.hr
                        }}
                        prediction={prediction}
                    />
                )}
                <MeasurementTable measurements={data?.measurement || {}} />
                <HeadAlert />
            </div>

            <button className="logout-button" onClick={onLogout}>
                Logout
            </button>
        </div>
    );
};

export default Dashboard;
