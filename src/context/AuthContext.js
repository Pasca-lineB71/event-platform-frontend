import React, { createContext, useState, useEffect, useCallback } from 'react';
import { storage } from '../utils/storage';
import { authAPI } from '../api/axiosConfig';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Charger l'utilisateur au démarrage
  useEffect(() => {
    const loadUser = async () => {
      try {
        const savedUser = await storage.getUser();
        const accessToken = await storage.getAccessToken();
        if (savedUser && accessToken) {
          setUser(savedUser);
        }
      } catch (error) {
        console.error('Erreur lors du chargement de l’utilisateur:', error);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  // Logout
  const logout = useCallback(async () => {
    await storage.clearAll();
    setUser(null);
  }, []);

  // Login
  const login = async (username, password) => {
    try {
      const data = await authAPI.login(username, password);
      await storage.saveTokens(data.access, data.refresh);

      // Récupérer le profil après login
      const profile = await authAPI.getProfile();
      await storage.saveUser(profile);

      setUser(profile);

      // Pas besoin de navigation ici : le AppNavigator rend Main automatiquement
      return profile;
    } catch (error) {
      console.error('Erreur de connexion :', error);
      throw error; // pour l’afficher dans le screen Login
    }
  };

  // Register
  const register = async (formData) => {
    const response = await authAPI.register(formData);
    return response;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isLoggedIn: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
