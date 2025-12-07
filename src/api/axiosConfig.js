// src/api/axiosConfig.js
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = 'http://192.168.11.163:8000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token à chaque requête
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs 401 (token expiré)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await AsyncStorage.getItem('refresh_token');
        const response = await axios.post(`${API_URL}/token/refresh/`, {
          refresh: refreshToken,
        }, {
          headers: { 'Content-Type': 'application/json' }
        });

        const { access } = response.data;
        await AsyncStorage.setItem('access_token', access);

        originalRequest.headers.Authorization = `Bearer ${access}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Token de rafraîchissement expiré, déconnecter l'utilisateur
        await AsyncStorage.multiRemove(['access_token', 'refresh_token', 'user']);

        // Déconnexion via AuthContext
        if (global.logout) {
          global.logout();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// ===== AUTHENTIFICATION =====
export const authAPI = {
  login: async (username, password) => {
    const response = await axios.post(
      `${API_URL}/token/`,
      { username, password },
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    return response.data;
  },

  register: async (userData) => {
    const response = await axios.post(
      `${API_URL}/users/`,
      userData,
      {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/users/me/');
    return response.data;
  },
};

// ===== ÉVÉNEMENTS =====
export const eventsAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('/events/', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/events/${id}/`);
    return response.data;
  },

  create: async (eventData) => {
    const response = await api.post('/events/', eventData);
    return response.data;
  },

  update: async (id, eventData) => {
    const response = await api.put(`/events/${id}/`, eventData);
    return response.data;
  },

  publish: async (id) => {
    const response = await api.post(`/events/${id}/publier/`);
    return response.data;
  },

  getMesEvenements: async () => {
    const response = await api.get('/events/mes_evenements/');
    return response.data;
  },
};

// ===== CATÉGORIES =====
export const categoriesAPI = {
  getAll: async () => {
    const response = await api.get('/events/categories/');
    return response.data;
  },
};

// ===== BILLETS =====
export const ticketsAPI = {
  getByEvent: async (eventId) => {
    const response = await api.get(`/tickets/?event=${eventId}`);
    return response.data;
  },
  create: async (ticketData) => {
    const response = await api.post('/tickets/', ticketData);
    return response.data;
  },

  // ✅ AJOUT : Mettre à jour un billet (pour réapprovisionnement)
  update: async (id, ticketData) => {
    const response = await api.patch(`/tickets/${id}/`, ticketData);
    return response.data;
  },
};

// ===== INSCRIPTIONS =====
export const registrationsAPI = {
  // ✅ CORRECTION : Utiliser mes_inscriptions pour récupérer les inscriptions de l'utilisateur
  getMy: async () => {
    const response = await api.get('/registrations/mes_inscriptions/');
    return response.data;
  },

  getMesInscriptions: async () => {
    const response = await api.get('/registrations/mes_inscriptions/');
    return response.data;
  },

  // ✅ Créer une inscription
  create: async (registrationData) => {
    const response = await api.post('/registrations/', registrationData);
    return response.data;
  },

  // ✅ Annuler une inscription
  annuler: async (id) => {
    const response = await api.post(`/registrations/${id}/annuler/`);
    return response.data;
  },

  // ✅ Confirmer une inscription (organisateur)
  confirmer: async (registrationId) => {
    const response = await api.post(`/registrations/${registrationId}/confirmer/`);
    return response.data;
  },

  // ✅ Refuser une inscription (organisateur)
  refuser: async (registrationId, raison = '') => {
    const response = await api.post(
      `/registrations/${registrationId}/refuser/`,
      { raison }
    );
    return response.data;
  },

  // ✅ Récupérer le QR code
  getQRCode: async (id) => {
    const response = await api.get(`/registrations/${id}/mon_qr_code/`);
    return response.data;
  },

  // ✅ Vérifier un QR code
  verifierQR: async (codeQR) => {
    const response = await api.post('/registrations/verifier_qr/', {
      code_qr: codeQR,
    });
    return response.data;
  },

  // ✅ Récupérer les inscriptions d'un événement
  getByEvent: async (eventId) => {
    const response = await api.get(`/registrations/?event=${eventId}`);
    return response.data;
  },
};

// ===== PAIEMENTS =====
export const paymentsAPI = {
  simuler: async (registrationId, methodePaiement = 'card') => {
    const response = await api.post('/payments/simuler_paiement/', {
      registration_id: registrationId,
      methode_paiement: methodePaiement,
    });
    return response.data;
  },

  demanderRemboursement: async (id) => {
    const response = await api.post(`/payments/${id}/demander_remboursement/`);
    return response.data;
  },
};

// ===== COMMENTAIRES =====
export const commentsAPI = {
  getByEvent: async (eventId) => {
    const response = await api.get(`/comments/?event=${eventId}`);
    return response.data;
  },

  create: async (commentData) => {
    const response = await api.post('/comments/', commentData);
    return response.data;
  },
};

// ===== NOTIFICATIONS =====
export const notificationsAPI = {
  // Récupérer toutes les notifications
  getAll: async () => {
    const response = await api.get('/notifications/');
    return response.data;
  },

  // Récupérer par utilisateur
  getByUser: async (userId) => {
    const response = await api.get(`/notifications/?user=${userId}`);
    return response.data;
  },

  // ✅ CORRECTION CRITIQUE : Marquer comme lue
   markAsRead: async (id) => {
  const response = await api.post(`/notifications/${id}/marquer_lue/`);
  return response.data;
},

  // Récupérer le nombre de notifications non lues
  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread_count/');
    return { count: response.data.count };
  },

  // ✅ AJOUT : Marquer toutes comme lues
  markAllAsRead: async () => {
    const response = await api.post('/notifications/marquer_toutes_lues/');
    return response.data;
  },

  // ✅ AJOUT : Supprimer une notification
  delete: async (id) => {
    const response = await api.delete(`/notifications/${id}/`);
    return response.data;
  },
};

// ===== MESSAGERIE =====
export const messagesAPI = {
  // Récupérer les messages avec un utilisateur
  getMessages: async (userId) => {
    const response = await api.get(`/messagerie/?receiver=${userId}`);
    return response.data;
  },

  // Envoyer un message
  sendMessage: async (messageData) => {
    const response = await api.post('/messagerie/', messageData);
    return response.data;
  },

  // Marquer un message comme lu
  markAsRead: async (messageId) => {
    const response = await api.patch(`/messagerie/${messageId}/`, { lu: true });
    return response.data;
  },

  // ✅ AJOUT : Récupérer le nombre de messages non lus
  getUnreadCount: async () => {
    const response = await api.get('/messagerie/unread_count/');
    return response.data;
  },

  // ✅ AJOUT : Récupérer les conversations
  getConversations: async () => {
    const response = await api.get('/messagerie/conversations/');
    return response.data;
  },
};

export default api;