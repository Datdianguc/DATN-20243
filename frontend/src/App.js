import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  // Initialize userId from localStorage if available
  const [userId, setUserId] = useState(() => {
    return localStorage.getItem('userId') || null;
  });

  // Update localStorage whenever userId changes
  useEffect(() => {
    if (userId) {
      localStorage.setItem('userId', userId);
    } else {
      localStorage.removeItem('userId');
    }
  }, [userId]);

  return (
    <div className="App">
      {!userId ? (
        <Login onLogin={setUserId} />
      ) : (
        <Dashboard onLogout={() => {
          setUserId(null);
          localStorage.removeItem('userId');
        }} />
      )}
    </div>
  );
}

export default App;
