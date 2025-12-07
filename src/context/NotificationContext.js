// src/context/NotificationContext.js
import React, { createContext, useState, useCallback, useEffect } from 'react';
import { notificationsAPI } from '../api/axiosConfig';
import messagesAPI from '../../services/messagesApi'; // ✅ Corrigé : remonter de 2 niveaux

export const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [unreadCount, setUnreadCount] = useState(0);
  const [messageUnreadCount, setMessageUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // ✅ Fonction pour rafraîchir les compteurs
  const refreshCounts = useCallback(async () => {
    try {
      setLoading(true);
      
      // Charger notifications et messages en parallèle
      const [notifData, msgData] = await Promise.all([
        notificationsAPI.getUnreadCount().catch(err => {
          console.log('⚠️ Erreur notifs:', err);
          return { count: 0 };
        }),
        messagesAPI.getUnreadCount().catch(err => {
          console.log('⚠️ Erreur messages:', err);
          return { count: 0 };
        })
      ]);
      
      console.log('🔄 Compteurs rafraîchis - Notifs:', notifData.count, 'Messages:', msgData.count);
      
      setUnreadCount(notifData.count > 0 ? notifData.count : 0);
      setMessageUnreadCount(msgData.count > 0 ? msgData.count : 0);
      
    } catch (error) {
      console.log('❌ Erreur rafraîchissement compteurs:', error);
      // Ne pas réinitialiser à 0 en cas d'erreur
    } finally {
      setLoading(false);
    }
  }, []);

  // ✅ Rafraîchissement automatique toutes les 30 secondes
  useEffect(() => {
    refreshCounts(); // Chargement initial
    
    const interval = setInterval(refreshCounts, 30000);
    
    return () => clearInterval(interval);
  }, [refreshCounts]);

  return (
    <NotificationContext.Provider 
      value={{ 
        unreadCount, 
        messageUnreadCount, 
        refreshCounts,
        loading
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};