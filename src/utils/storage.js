// src/utils/storage.js
import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  // Sauvegarder les tokens après connexion
  saveTokens: async (accessToken, refreshToken) => {
    try {
      await AsyncStorage.multiSet([
        ['access_token', accessToken],
        ['refresh_token', refreshToken],
      ]);
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des tokens:', error);
      return false;
    }
  },

  // Récupérer le token d'accès
  getAccessToken: async () => {
    try {
      return await AsyncStorage.getItem('access_token');
    } catch (error) {
      console.error('Erreur lors de la récupération du token:', error);
      return null;
    }
  },

  // Sauvegarder les infos utilisateur
  saveUser: async (user) => {
    try {
      await AsyncStorage.setItem('user', JSON.stringify(user));
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de l\'utilisateur:', error);
      return false;
    }
  },

  // Récupérer les infos utilisateur
  getUser: async () => {
    try {
      const user = await AsyncStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Erreur lors de la récupération de l\'utilisateur:', error);
      return null;
    }
  },

  // Déconnexion (supprimer tout)
  clearAll: async () => {
    try {
      await AsyncStorage.multiRemove(['access_token', 'refresh_token', 'user']);
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      return false;
    }
  },

  // Vérifier si l'utilisateur est connecté
  isLoggedIn: async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      return !!token;
    } catch (error) {
      return false;
    }
  },
};