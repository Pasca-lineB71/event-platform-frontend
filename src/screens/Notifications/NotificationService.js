// src/services/NotificationService.js
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { notificationsAPI } from '../../api/axiosConfig';

// Configuration du comportement des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  // Demander les permissions
  async requestPermissions() {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('❌ Permission notifications refusée');
        return false;
      }

      console.log('✅ Permission notifications accordée');
      return true;
    } catch (error) {
      console.error('Erreur permissions notifications:', error);
      return false;
    }
  }

  // Configurer le canal de notification (Android)
  async setupNotificationChannel() {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Notifications',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#118186ff',
        sound: 'default',
      });
    }
  }

  // Afficher une notification locale
  async showLocalNotification(title, body, data = {}) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: title,
          body: body,
          data: data,
          sound: 'default',
          badge: 1,
        },
        trigger: null, // Immédiatement
      });
    } catch (error) {
      console.error('Erreur affichage notification:', error);
    }
  }

  // Polling pour vérifier les nouvelles notifications
  startPolling(intervalMs = 60000) { // 60 secondes par défaut
    let lastCount = 0;

    const checkNotifications = async () => {
      try {
        const data = await notificationsAPI.getUnreadCount();
        const currentCount = data.count || 0;

        // Si de nouvelles notifications
        if (currentCount > lastCount && currentCount > 0) {
          const diff = currentCount - lastCount;
          
          // Récupérer les notifications récentes pour avoir les détails
          const notifications = await notificationsAPI.getAll();
          const latestNotif = notifications.results?.[0];

          if (latestNotif) {
            await this.showLocalNotification(
              latestNotif.titre || 'Nouvelle notification',
              latestNotif.message || 'Vous avez une nouvelle notification',
              { notificationId: latestNotif.id }
            );
          } else {
            await this.showLocalNotification(
              '🔔 Nouvelles notifications',
              `Vous avez ${diff} nouvelle${diff > 1 ? 's' : ''} notification${diff > 1 ? 's' : ''}`,
              {}
            );
          }
        }

        lastCount = currentCount;
      } catch (error) {
        console.log('Erreur polling notifications:', error);
      }
    };

    // Première vérification immédiate
    checkNotifications();

    // Puis vérification périodique
    const interval = setInterval(checkNotifications, intervalMs);

    // Retourner une fonction pour arrêter le polling
    return () => clearInterval(interval);
  }

  // Écouter les clics sur notifications
  addNotificationClickListener(callback) {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      callback(data);
    });

    return () => subscription.remove();
  }

  // Effacer toutes les notifications affichées
  async clearAllNotifications() {
    await Notifications.dismissAllNotificationsAsync();
  }

  // Effacer le badge
  async clearBadge() {
    await Notifications.setBadgeCountAsync(0);
  }
}

export default new NotificationService();