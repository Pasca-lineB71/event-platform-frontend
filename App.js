import 'react-native-gesture-handler';
import 'react-native-reanimated';
import React, { useEffect, useContext } from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { NotificationProvider } from './src/context/NotificationContext'; // ✅ AJOUTER CETTE LIGNE
import NotificationService from './src/screens/Notifications/NotificationService';

// Composant qui gère les notifications (après l'authentification)
function NotificationHandler() {
  const { user } = useContext(AuthContext);

  useEffect(() => {
    if (!user) return; // Ne rien faire si pas connecté

    let stopPolling;

    const setupNotifications = async () => {
      // 1. Demander les permissions
      const hasPermission = await NotificationService.requestPermissions();
      if (!hasPermission) {
        console.log('⚠️ Notifications désactivées par l\'utilisateur');
        return;
      }

      // 2. Configurer le canal Android
      await NotificationService.setupNotificationChannel();

      // 3. Démarrer le polling (vérifier toutes les 60 secondes)
      stopPolling = NotificationService.startPolling(60000);

      // 4. Écouter les clics sur notifications
      const removeListener = NotificationService.addNotificationClickListener((data) => {
        console.log('🔔 Notification cliquée:', data);
        // TODO: Navigation vers la notification si besoin
        // navigation.navigate('Events', { screen: 'Notifications' });
      });

      return () => {
        if (removeListener) removeListener();
      };
    };

    setupNotifications();

    // Cleanup au démontage
    return () => {
      if (stopPolling) stopPolling();
    };
  }, [user]);

  return null; // Ce composant ne rend rien
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider> {/* ✅ AJOUTER CETTE LIGNE */}
        <StatusBar style="light" backgroundColor="#118186ff" />
        <NotificationHandler />
        <AppNavigator />
      </NotificationProvider> {/* ✅ FERMER ICI */}
    </AuthProvider>
  );
}