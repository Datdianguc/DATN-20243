// import React, { useEffect, useState } from 'react';
// import { socket, connectSocket } from '../services/socket';
// import ConnectionError from './ConnectionError';
// import '../styles/HeadAlert.css';

// const HeadAlert = () => {
//     const [alerts, setAlerts] = useState([]);
//     const [isConnected, setIsConnected] = useState(socket.connected);
//     const [connectionError, setConnectionError] = useState(false);

//     // Handle connection retry
//     const handleRetryConnection = () => {
//         setConnectionError(false);
//         connectSocket();
//     };

//     // Ensure socket connection when component mounts
//     useEffect(() => {
//         connectSocket();
//     }, []);

//     useEffect(() => {
//         // Connection event handlers
//         const onConnect = () => {
//             setIsConnected(true);
//             setConnectionError(false);
//         };
        
//         const onDisconnect = () => {
//             setIsConnected(false);
//             setConnectionError(true);
//         };

//         const onConnectError = () => {
//             setIsConnected(false);
//             setConnectionError(true);
//         };

//         // Alert event handlers
//         const onHeadAlert = (alert) => {
//             setAlerts(prev => [...prev, alert]);
//         };

//         const onAlertAcknowledged = ({ alert_id }) => {
//             setAlerts(prev => prev.map(alert => 
//                 alert.id === alert_id 
//                     ? { ...alert, acknowledged: true }
//                     : alert
//             ));
//         };

//         // Setup socket event listeners
//         socket.on('connect', onConnect);
//         socket.on('disconnect', onDisconnect);
//         socket.on('connect_error', onConnectError);
//         socket.on('head_alert', onHeadAlert);
//         socket.on('alert_acknowledged', onAlertAcknowledged);

//         // Cleanup listeners on unmount
//         return () => {
//             socket.off('connect', onConnect);
//             socket.off('disconnect', onDisconnect);
//             socket.off('connect_error', onConnectError);
//             socket.off('head_alert', onHeadAlert);
//             socket.off('alert_acknowledged', onAlertAcknowledged);
//         };
//     }, []);

//     const acknowledgeAlert = (alertId) => {
//         socket.emit('acknowledge_alert', { alert_id: alertId });
//     };

//     return (
//         <>
//             {connectionError && <ConnectionError onRetry={handleRetryConnection} />}
//             <div className="head-alerts-container">
//                 <div className="head-alerts-header">
//                     <h3>Head Position Alerts</h3>
//                     <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
//                         {isConnected ? 'Connected' : 'Disconnected'}
//                     </div>
//                 </div>
//                 <div className="alerts-list">
//                     {alerts.map((alert, index) => (
//                         <div 
//                             key={index} 
//                             className={`alert-item ${alert.acknowledged ? 'acknowledged' : ''}`}
//                         >
//                             <div className="alert-content">
//                                 <p className="alert-message">{alert.message}</p>
//                                 <p className="alert-time">
//                                     {new Date(alert.timestamp * 1000).toLocaleString()}
//                                 </p>
//                             </div>
//                             {!alert.acknowledged && (
//                                 <button 
//                                     className="acknowledge-btn"
//                                     onClick={() => acknowledgeAlert(alert.id)}
//                                     disabled={!isConnected}
//                                 >
//                                     Acknowledge
//                                 </button>
//                             )}
//                         </div>
//                     ))}
//                     {alerts.length === 0 && (
//                         <p className="no-alerts">No head position alerts</p>
//                     )}
//                 </div>
//             </div>
//         </>
//     );
// };

// export default HeadAlert;

import React, { useEffect, useState } from 'react';
import { connectSocket, disconnectSocket } from '../services/socket';
import '../styles/HeadAlert.css';

const HeadAlert = () => {
    const [alert, setAlert] = useState(null);
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const socket = connectSocket();

        socket.on('connect', () => {
            setConnected(true);
        });

        socket.on('disconnect', () => {
            setConnected(false);
        });

        socket.on('head_alert', (data) => {
            setAlert(data);
        });

        return () => {
            disconnectSocket();
        };
    }, []);

    if (!alert) return null;

    return (
        <div className={`head-alert ${alert.type || 'info'}`}>
            {alert.message}
        </div>
    );
};

export default HeadAlert;