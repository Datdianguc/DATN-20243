import React from 'react';
import '../styles/ConnectionError.css';

const ConnectionError = ({ onRetry }) => (
    <div className="connection-error">
        <div className="connection-error-content">
            <p>Unable to connect to the server</p>
            <button onClick={onRetry} className="retry-button">
                Retry Connection
            </button>
        </div>
    </div>
);

export default ConnectionError;
