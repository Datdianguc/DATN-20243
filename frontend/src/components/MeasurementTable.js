import React, { useState, useEffect } from 'react';
import '../styles/MeasurementTable.css';

const ITEMS_PER_PAGE = 20;

// Helper function to determine health status
const getHealthStatus = (hr, spo2) => {
    if (hr === 0 && spo2 > 0 && spo2 <= 100) return "Severe Hypoxemia";
    if (spo2 === 0 || spo2 > 100 || hr < 0) return "Unknown";
    
    // SpO2 classification
    let status = "Normal";
    if (spo2 >= 95 && spo2 <= 100) {
        if (hr < 60 || hr > 100) status = "Mild Hypoxemia";
    }
    else if (spo2 >= 91 && spo2 < 95) status = "Mild Hypoxemia";
    else if (spo2 >= 86 && spo2 < 91) status = "Moderate Hypoxemia";
    else if (spo2 > 0) status = "Severe Hypoxemia";
    
    return status;
};

const MeasurementTable = ({ measurements }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [pageCache, setPageCache] = useState({});

    // Cleanup page cache when measurements change significantly
    useEffect(() => {
        const cleanupCache = () => {
            const currentKey = JSON.stringify(measurementArray);
            setPageCache(prev => {
                const newCache = { [currentKey]: true };
                return newCache;
            });
        };
        cleanupCache();
    }, [measurements]);

    // Helper function to determine health status
    const getHealthStatus = (hr, spo2) => {
        if (hr === 0 && spo2 > 0 && spo2 <= 100) return "Severe Hypoxemia";
        if (spo2 === 0 || spo2 > 100 || hr < 0) return "Unknown";
        
        // SpO2 classification
        let status = "Normal";
        if (spo2 >= 95 && spo2 <= 100) {
            if (hr < 60 || hr > 100) status = "Mild Hypoxemia";
        }
        else if (spo2 >= 91 && spo2 < 95) status = "Mild Hypoxemia";
        else if (spo2 >= 86 && spo2 < 91) status = "Moderate Hypoxemia";
        else if (spo2 > 0) status = "Severe Hypoxemia";
        
        return status;
    };

    // Convert measurements to array and sort by time
    const measurementArray = React.useMemo(() => {
        return Object.values(measurements || {})
            .filter(measurement => measurement !== null)
            .map(measurement => {
                const hr = measurement.heart_rate || 0;
                const spo2 = measurement.spo2 || 0;
                return {
                    time: String(measurement.timestamp || ''),
                    heart_rate: hr,
                    spo2: spo2,
                    status: getHealthStatus(hr, spo2)
                };
            });
    }, [measurements]);

    // Sort by time in descending order (newest first)
    const sortedMeasurements = React.useMemo(() => {
        const parseTimestamp = (timestamp) => {
            if (!timestamp) return 0;
            // Handle YYMMDD_HHMMSS format
            if (timestamp.includes('_')) {
                const [date, time] = timestamp.split('_');
                // Convert to a standardized format for proper comparison
                return parseInt(`20${date}${time}`);
            }
            // For numeric timestamps, pad them to ensure proper ordering
            return parseInt(timestamp) || 0;
        };

        return [...measurementArray].sort((a, b) => {
            const timeA = String(a.time || '');
            const timeB = String(b.time || '');

            // Give priority to formatted timestamps (YYMMDD_HHMMSS)
            const isFormattedA = timeA.includes('_');
            const isFormattedB = timeB.includes('_');

            // If one is formatted and the other isn't, prioritize the formatted one
            if (isFormattedA && !isFormattedB) return -1;
            if (!isFormattedA && isFormattedB) return 1;

            // If both are the same format, compare their values
            const numA = parseTimestamp(timeA);
            const numB = parseTimestamp(timeB);
            return numB - numA;
        });
    }, [measurementArray]);

    // Handle pagination and cache
    useEffect(() => {
        // Reset to first page only when measurements data actually changes
        const measurementsKey = JSON.stringify(measurementArray);
        if (!pageCache[measurementsKey]) {
            setCurrentPage(1);
            setPageCache(prev => ({ ...prev, [measurementsKey]: true }));
        }
    }, [measurementArray, pageCache]);

    // Memoize pagination calculations
    const totalPages = React.useMemo(() => {
        return Math.max(1, Math.ceil(sortedMeasurements.length / ITEMS_PER_PAGE));
    }, [sortedMeasurements.length]);

    // Ensure current page is valid
    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);
    
    // Get current page data with error handling
    const currentMeasurements = React.useMemo(() => {
        try {
            const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
            if (startIndex < 0) return [];
            return sortedMeasurements.slice(startIndex, Math.min(startIndex + ITEMS_PER_PAGE, sortedMeasurements.length));
        } catch (error) {
            console.error('Error getting current measurements:', error);
            return [];
        }
    }, [currentPage, sortedMeasurements]);

    // Handle window resize
    useEffect(() => {
        const handleResize = () => {
            const tableContainer = document.querySelector('.table-responsive');
            if (tableContainer) {
                tableContainer.style.height = `${Math.max(600, window.innerHeight - 300)}px`;
            }
        };
        
        window.addEventListener('resize', handleResize);
        handleResize(); // Initial call
        
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'severe hypoxemia':
                return '#dc3545';
            case 'moderate hypoxemia':
                return '#fd7e14';
            case 'mild hypoxemia':
                return '#ffc107';
            case 'normal':
                return '#28a745';
            default:
                return '#6c757d';
        }
    };

    const formatTimestamp = (timestamp) => {
        if (!timestamp || typeof timestamp !== 'string') return '';
        
        // Handle the YYMMDD_HHMMSS format
        if (timestamp.includes('_')) {
            const [date, time] = timestamp.split('_');
            if (date.length === 6 && time.length === 6) {
                const year = '20' + date.slice(0, 2);
                const month = date.slice(2, 4);
                const day = date.slice(4, 6);
                const hour = time.slice(0, 2);
                const minute = time.slice(2, 4);
                const second = time.slice(4, 6);
                return `${day}/${month}/${year} ${hour}:${minute}:${second}`;
            }
        }
        
        return timestamp; // Return original if format doesn't match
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
                        {currentMeasurements.map((measurement) => (
                            <tr key={measurement.time}>
                                <td>{formatTimestamp(measurement.time)}</td>
                                <td>{measurement.heart_rate}</td>
                                <td>{measurement.spo2}</td>
                                <td style={{ color: getStatusColor(measurement.status) }}>
                                    {measurement.status}
                                </td>
                            </tr>
                        ))}
                        {/* Fill empty rows to maintain consistent table height */}
                        {currentMeasurements.length === 0 ? (
                            <tr>
                                <td colSpan="4" className="no-data">
                                    No measurements available
                                </td>
                            </tr>
                        ) : (
                            // Fill remaining rows with empty data to maintain height
                            Array.from({ length: Math.max(0, ITEMS_PER_PAGE - currentMeasurements.length) }).map((_, index) => (
                                <tr key={`empty-${index}`} className="empty-row">
                                    <td>&nbsp;</td>
                                    <td>&nbsp;</td>
                                    <td>&nbsp;</td>
                                    <td>&nbsp;</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
                {totalPages > 1 && (
                    <div className="pagination">
                        <button 
                            onClick={() => {
                                setCurrentPage(prev => {
                                    const newPage = Math.max(1, prev - 1);
                                    // Scroll to top of table when changing pages
                                    document.querySelector('.table-responsive')?.scrollTo(0, 0);
                                    return newPage;
                                });
                            }}
                            disabled={currentPage === 1}
                            className="pagination-button"
                        >
                            Previous
                        </button>
                        <span className="pagination-info">Page {currentPage} of {totalPages}</span>
                        <button 
                            onClick={() => {
                                setCurrentPage(prev => {
                                    const newPage = Math.min(totalPages, prev + 1);
                                    // Scroll to top of table when changing pages
                                    document.querySelector('.table-responsive')?.scrollTo(0, 0);
                                    return newPage;
                                });
                            }}
                            disabled={currentPage === totalPages}
                            className="pagination-button"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MeasurementTable;
