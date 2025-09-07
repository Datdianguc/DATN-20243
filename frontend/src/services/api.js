// import axios from 'axios';

// const API_URL = 'http://localhost:5000';

// export const login = async (username, password) => {
//     try {
//         const response = await axios.post(API_URL + '/', { username, password });
//         return response.data;
//     } catch (error) {
//         throw error.response?.data || 'An error occurred';
//     }
// };

// export const getDashboardData = async (userId = "1") => {
//     try {
//         const response = await fetch(
//             `https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app/user/${userId}/measurement.json`
//         );
//         const data = await response.json();
//         return {
//             measurement: data || {}
//         };
//     } catch (error) {
//         console.error('Error fetching dashboard data:', error);
//         throw error;
//     }
// };

// export const getPrediction = async (userId = "1") => {
//     try {
//         const response = await fetch(
//             `https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app/user/${userId}/prediction.json`
//         );
//         const data = await response.json();
//         return data || {};
//     } catch (error) {
//         console.error('Error fetching prediction:', error);
//         throw error;
//     }
// };

// export const uploadData = async (data) => {
//     try {
//         const response = await axios.post(`${API_URL}/upload`, data);
//         return response.data;
//     } catch (error) {
//         throw error.response?.data || 'An error occurred';
//     }
// };

import axios from 'axios';

const FIREBASE_URL = 'https://wristband-spo2-default-rtdb.asia-southeast1.firebasedatabase.app';
const FLASK_URL = 'http://localhost:5000';

export const getDashboardData = async (userId = "user_id_1") => {
    try {
        // Get user measurement data from Firebase
        const response = await axios.get(`${FIREBASE_URL}/user/${userId}/measurement.json`);
        const measurementData = response.data;
        
        if (!measurementData) {
            console.warn('No measurement data found for user:', userId);
            return { measurement: {} };
        }

        return {
            measurement: measurementData
        };
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        throw new Error('Failed to fetch dashboard data');
    }
};

export const getPrediction = async (userId = "user_id_1") => {
    try {
        // Try to get prediction from Flask server first
        const response = await axios.get(`${FLASK_URL}/predict/${userId}`);
        return response.data.prediction || {};
    } catch (error) {
        console.error('Error fetching prediction from Flask server:', error);
        // Fallback to Firebase if Flask server is not available
        try {
            const response = await axios.get(`${FIREBASE_URL}/user/${userId}/prediction.json`);
            return response.data || {};
        } catch (fbError) {
            console.error('Error fetching prediction from Firebase:', fbError);
            throw error;
        }
    }
};

export const trainModel = async (userId = "user_id_1") => {
    try {
        const response = await axios.post(`${FLASK_URL}/train/${userId}`);
        return response.data;
    } catch (error) {
        console.error('Error training model:', error);
        throw new Error('Failed to train model');
    }
};

export const verifyLogin = async (username, password) => {
    try {
        const response = await axios.get(`${FIREBASE_URL}/auth/1.json`);
        const authData = response.data;

        if (authData?.username === username && String(authData?.password) === String(password)) {
            // After successful login, verify Flask server connection
            try {
                await axios.get(`${FLASK_URL}/health`);
            } catch (e) {
                console.warn('Flask server not accessible:', e);
                // Continue anyway since we have Firebase data
            }
            return "1";
        }
        throw new Error('Invalid credentials');
    } catch (error) {
        console.error('Login error:', error);
        throw new Error('Login failed');
    }
};