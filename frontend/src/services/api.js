import axios from 'axios';

const API_URL = 'http://localhost:5000';

export const login = async (username, password) => {
    try {
        const response = await axios.post(API_URL + '/', { username, password });
        return response.data;
    } catch (error) {
        throw error.response?.data || 'An error occurred';
    }
};

export const getDashboardData = async (userId) => {
    try {
        const response = await axios.get(`${API_URL}/dashboard/${userId}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || 'An error occurred';
    }
};

export const getPrediction = async (userId) => {
    try {
        const response = await axios.get(`${API_URL}/predict/${userId}`);
        return response.data;
    } catch (error) {
        throw error.response?.data || 'Failed to get prediction';
    }
};

export const uploadData = async (data) => {
    try {
        const response = await axios.post(`${API_URL}/upload`, data);
        return response.data;
    } catch (error) {
        throw error.response?.data || 'An error occurred';
    }
};
