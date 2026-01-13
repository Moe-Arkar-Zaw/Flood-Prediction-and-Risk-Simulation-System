import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (username, password) => 
    api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

// Admin API
export const adminAPI = {
  // Stations
  getStations: () => api.get('/admin/stations'),
  getStationLatest: (stationId) => api.get(`/admin/stations/${stationId}/latest`),
  triggerScrape: () => api.post('/admin/stations/scrape'),
  
  // Predictions
  runPrediction: (stationId) => api.post('/admin/predict', { station_id: stationId }),
  getPredictionTimeline: (stationId) => api.get(`/admin/predictions/${stationId}/timeline`),
  
  // Explanations
  explainPrediction: (predictionId) => api.get(`/admin/predictions/${predictionId}/explain`),
  
  // Alerts
  createAlert: (data) => api.post('/admin/alerts', data),
  updateAlert: (alertId, data) => api.put(`/admin/alerts/${alertId}`, data),
  getAlerts: (publishedOnly = false) => api.get('/admin/alerts', { params: { published_only: publishedOnly } }),
  generateAlertMessage: (alertId) => api.post(`/admin/alerts/${alertId}/generate-message`),
};

// Public API
export const publicAPI = {
  // Dashboard
  getActiveAlerts: () => api.get('/public/alerts/active'),
  getStationsStatus: () => api.get('/public/stations/status'),
  getDashboardSummary: () => api.get('/public/dashboard/summary'),
  
  // Timeline
  getFloodTimeline: (stationId) => api.get(`/public/stations/${stationId}/timeline`),
  
  // Basin
  getBasinRisk: () => api.get('/public/basins/risk'),
  getBasinStations: (basinName) => api.get(`/public/basins/${basinName}/stations`),
  
  // Critical Stations
  getCriticalStations: (limit = 3) => api.get('/public/stations/critical', { params: { limit } }),
  
  // Emergency
  getShelters: (state = null, district = null) => 
    api.get('/public/emergency/shelters', { params: { state, district } }),
  getContacts: () => api.get('/public/emergency/contacts'),
  getSafetyGuidelines: () => api.get('/public/emergency/safety-guidelines'),
};

export default api;