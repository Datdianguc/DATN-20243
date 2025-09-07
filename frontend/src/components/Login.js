import React, { useState } from 'react';
import { verifyLogin } from '../services/api';
import '../styles/Login.css';

const Login = ({ onLogin }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // const handleSubmit = async (e) => {
    //     e.preventDefault();
    //     setError
    //     try {
    //         const response = await login(username, password);
    //         onLogin(response.userId);
    //     } catch (err) {
    //         setError(err.message || 'Login failed');
    //     }
    // };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        try {
            // Ensure exact string format
            const trimmedUsername = username.trim();
            const trimmedPassword = password.trim();

            const userId = await verifyLogin(trimmedUsername, trimmedPassword);
            if (userId) {
                onLogin(userId);
            } else {
                setError('Login failed');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleSubmit(e);
        }
    };

    return (
        <div className="login-container">
            <form onSubmit={handleSubmit}>
                <h2>Healthband Login</h2>
                {error && <div className="error">{error}</div>}
                <div className="form-group">
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyDown={handleKeyPress}
                    />
                </div>
                <div className="form-group">
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>
                <button type="submit">Log In</button>
            </form>
        </div>
    );
};

export default Login;
