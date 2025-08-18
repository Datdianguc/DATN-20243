import React, { useState } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  const [userId, setUserId] = useState(null);

  return (
    <div className="App">
      {!userId ? (
        <Login onLogin={setUserId} />
      ) : (
        <Dashboard userId={userId} onLogout={() => setUserId(null)} />
      )}
    </div>
  );
}

export default App;
