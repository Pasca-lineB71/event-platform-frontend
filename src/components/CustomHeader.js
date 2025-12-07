// src/components/CustomHeader.js
import React, { useContext, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons as Icon } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { NotificationContext } from '../context/NotificationContext'; // ✅ Importer

const APP_GREEN = "#118186ff";

export default function CustomHeader({ title = "Évènements" }) {
  const navigation = useNavigation();
  const { user } = useContext(AuthContext);
  
  // ✅ Utiliser le Context
  const { unreadCount, messageUnreadCount, refreshCounts } = useContext(NotificationContext);

  useEffect(() => {
    // ✅ Rafraîchir quand on revient sur l'écran
    const unsubscribe = navigation.addListener('focus', () => {
      console.log('🔄 CustomHeader - Rafraîchissement des compteurs');
      refreshCounts();
    });

    return unsubscribe;
  }, [navigation, refreshCounts]);

  return (
    <View style={styles.headerTop}>
      <Text style={styles.headerTitle}>{title}</Text>

      <View style={styles.headerIcons}>
        {/* Bouton Notifications avec badge */}
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.navigate('Events', { screen: 'Notifications' })}
        >
          <Icon name="notifications-outline" size={26} color="#fff" />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Messages avec badge */}
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => navigation.navigate('MessagesList')}
        >
          <Icon name="chatbubble-ellipses-outline" size={26} color="#fff"/>
          {messageUnreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {messageUnreadCount > 99 ? '99+' : messageUnreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Bouton Profil */}
        <TouchableOpacity
          style={styles.profileCircle}
          onPress={() => navigation.navigate('Events', { screen: 'Profile' })}
        >
          <Text style={styles.profileLetter}>
            {user?.first_name?.[0]?.toUpperCase() || 
             user?.username?.[0]?.toUpperCase() || 
             'U'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: APP_GREEN,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconButton: {
    marginRight: 15,
    padding: 5,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ff3b30',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: APP_GREEN,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  profileCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  profileLetter: {
    color: APP_GREEN,
    fontWeight: "bold",
    fontSize: 18,
  },
});