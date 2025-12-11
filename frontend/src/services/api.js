import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000, // 30 seconds timeout
});

export const playerAPI = {
    getAll: () => api.get('/players/'),
    getById: (id) => api.get(`/players/${id}/`),
    create: (data) => api.post('/players/', data),
    update: (id, data) => api.put(`/players/${id}/`, data),
    delete: (id) => api.delete(`/players/${id}/`),
};

export const tournamentAPI = {
    getAll: () => api.get('/tournaments/'),
    getById: (id) => api.get(`/tournaments/${id}/`),
    create: (data) => api.post('/tournaments/', data),
    update: (id, data) => api.put(`/tournaments/${id}/`, data),
    delete: (id) => api.delete(`/tournaments/${id}/`),
};

export const matchAPI = {
    getAll: () => api.get('/matches/'),
    getById: (id) => api.get(`/matches/${id}/`),
    create: (data) => api.post('/matches/', data),
    update: (id, data) => api.put(`/matches/${id}/`, data),
    delete: (id) => api.delete(`/matches/${id}/`),

    // Poker game actions
    startGame: (id, config) => api.post(`/matches/${id}/start_game/`, config),
    playerAction: (id, playerId, action, amount = 0) => api.post(`/matches/${id}/player_action/`, {
        player_id: playerId,
        type: action,
        amount: amount
    }),
    toggleSitOut: (id, playerId) => api.post(`/matches/${id}/toggle_sit_out/`, {
        player_id: playerId
    }),
    requestTime: (id, playerId) => api.post(`/matches/${id}/request_time/`, {
        player_id: playerId
    }),
};

export default api;

