import React, { useEffect, useState, useContext } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { notificationsAPI } from '../../api/axiosConfig';
import { AuthContext } from '../../context/AuthContext';
import { NotificationContext } from '../../context/NotificationContext'; // ✅ Importer
import { Colors } from '../../theme';

export default function NotificationsScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const { refreshCounts } = useContext(NotificationContext); // ✅ Récupérer la fonction
  
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await notificationsAPI.getByUser(user.id);
      
      // Vérifie que c'est bien un tableau
      const allNotifications = data?.results || data || [];
      
      if (!Array.isArray(allNotifications)) {
        console.warn('⚠️ Format de réponse inattendu:', typeof allNotifications);
        setNotifications([]);
        return;
      }
      
      // Filtre en toute sécurité (exclut messages privés)
      const systemNotifications = allNotifications.filter(
        notif => notif.type !== 'message_new' && notif.type !== 'comment_reply'
      );
      
      console.log('📊 Total notifications système:', systemNotifications.length);
      setNotifications(systemNotifications);
      
    } catch (error) {
      console.error("❌ Erreur chargement notifications", error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    refreshCounts(); // ✅ Rafraîchir aussi les compteurs
    setRefreshing(false);
  };

  const markAsRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      
      // Mise à jour locale
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id ? { ...n, est_lue: true } : n
        )
      );
      
      // ✅ IMPORTANT : Rafraîchir le compteur immédiatement
      console.log('✅ Notification marquée comme lue, rafraîchissement du badge');
      refreshCounts();
      
    } catch (error) {
      console.log("❌ Erreur mise à jour notification", error);
    }
  };

  // 🎯 Gestion des différents types de notifications
  const handleNotificationPress = (notification) => {
    // Marquer comme lue
    if (!notification.est_lue) {
      markAsRead(notification.id);
    }

    console.log("🧭 Notification cliquée:", notification.type);

    switch (notification.type) {

      // ✅ ORGANISATEUR → Gérer les inscriptions
      case 'inscription_pending':
        if (notification.event_id) {
          navigation.navigate('Events', {
            screen: 'ManageRegistrations',
            params: { eventId: notification.event_id }
          });
        }
        break;

      // ✅ PARTICIPANT → Voir ses billets + QR Code possible
      case 'inscription_confirmed':
        navigation.navigate('MyRegistrations', {
          screen: 'MyRegistrationsList'
        });
        break;

      // ✅ REFUS → Voir ses billets
      case 'inscription_refused':
        navigation.navigate('MyRegistrations', {
          screen: 'MyRegistrationsList'
        });
        break;

      default:
        console.log("Type de notification non géré");
        break;
    }
  };

  // 🎨 Styles et boutons dynamiques selon le type
  const getNotificationStyle = (type) => {
    switch (type) {
      case 'inscription_confirmed':
        return { icon: '✅', color: '#4caf50', bgColor: '#e8f5e9' };
      case 'inscription_refused':
        return { icon: '❌', color: '#f44336', bgColor: '#ffebee' };
      case 'inscription_pending':
        return { icon: '⏳', color: '#ff9800', bgColor: '#fff3e0' };
      default:
        return { icon: '📢', color: Colors.primary, bgColor: '#eef6ff' };
    }
  };

  const renderNotificationCard = ({ item }) => {
    const style = getNotificationStyle(item.type);
    
    return (
      <TouchableOpacity onPress={() => handleNotificationPress(item)}>
        <View style={[
          styles.card,
          item.est_lue ? styles.read : { backgroundColor: style.bgColor }
        ]}>
          {/* En-tête avec icône */}
          <View style={styles.header}>
            <Text style={styles.icon}>{style.icon}</Text>
            <Text style={[styles.title, { color: style.color }]}>{item.titre}</Text>
          </View>

          {/* Message */}
          <Text style={styles.message}>{item.message}</Text>

          {/* Date */}
          <Text style={styles.date}>
            {new Date(item.created_at).toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </Text>

          {/* Boutons d'action selon le type */}
          {!item.est_lue && item.type === 'inscription_pending' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: style.color }]}
              onPress={() => handleNotificationPress(item)}
            >
              <Text style={styles.actionButtonText}>Gérer cette inscription</Text>
            </TouchableOpacity>
          )}

          {!item.est_lue && item.type === 'inscription_confirmed' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: style.color }]}
              onPress={() => handleNotificationPress(item)}
            >
              <Text style={styles.actionButtonText}>Voir mes billets</Text>
            </TouchableOpacity>
          )}

          {!item.est_lue && item.type === 'inscription_refused' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: style.color }]}
              onPress={() => handleNotificationPress(item)}
            >
              <Text style={styles.actionButtonText}>Voir mes billets</Text>
            </TouchableOpacity>
          )}

          {/* Badge "Non lue" */}
          {!item.est_lue && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>Nouveau</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (notifications.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>📭</Text>
        <Text style={styles.emptySubtext}>Aucune notification</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={notifications}
      keyExtractor={(item) => item.id.toString()}
      contentContainerStyle={{ padding: 15 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
      }
      renderItem={renderNotificationCard}
    />
  );
}

const styles = StyleSheet.create({
  center: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    backgroundColor: '#fafafa'
  },
  card: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  read: { 
    backgroundColor: '#f5f5f5',
    opacity: 0.7
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    fontSize: 24,
    marginRight: 10,
  },
  title: {
    fontWeight: 'bold',
    fontSize: 16,
    flex: 1,
  },
  message: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 8,
    lineHeight: 20,
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  actionButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  unreadBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unreadText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 48,
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
});