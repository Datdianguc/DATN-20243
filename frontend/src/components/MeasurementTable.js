import React from 'react';
import '../styles/MeasurementTable.css';

const MeasurementTable = ({ measurements }) => {
    // Convert object of measurements to array and sort by timestamp
    const sortedMeasurements = Object.entries(measurements || {})
        .map(([timestamp, data]) => ({
            timestamp,
            ...data
        }))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    const getStatusColor = (status) => {
        if (status?.includes('Severe')) return '#dc3545';
        if (status?.includes('Moderate')) return '#fd7e14';
        return '#28a745';
    };

    const formatTimestamp = (timestamp) => {
        // Convert YYYYMMDD_HHMMSS to a more readable format
        const year = timestamp.slice(0, 4);
        const month = timestamp.slice(4, 6);
        const day = timestamp.slice(6, 8);
        const hour = timestamp.slice(9, 11);
        const minute = timestamp.slice(11, 13);
        const second = timestamp.slice(13, 15);
        return `${day}/${month}/${year} ${hour}:${minute}:${second}`;
    };

    return (
        <div className="measurement-table-container">
            <h3>Recent Measurements</h3>
            <div className="table-responsive">
                <table className="measurement-table">
                    <thead>
                        <tr>
                            <th>Time</th>
                            <th>Heart Rate (BPM)</th>
                            <th>SpO₂ (%)</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedMeasurements.map((measurement) => (
                            <tr key={measurement.timestamp}>
                                <td>{formatTimestamp(measurement.timestamp)}</td>
                                <td>{measurement.heart_rate}</td>
                                <td>{measurement.spo2}</td>
                                <td style={{ color: getStatusColor(measurement.status) }}>
                                    {measurement.status}
                                </td>
                            </tr>
                        ))}
                        {sortedMeasurements.length === 0 && (
                            <tr>
                                <td colSpan="4" className="no-data">
                                    No measurements available
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default MeasurementTable;
