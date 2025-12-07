import axios from 'axios';

export const API_URL = 'http://192.168.11.113:8000/api'; // ← ton IP Wi-Fi correcte

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient;
