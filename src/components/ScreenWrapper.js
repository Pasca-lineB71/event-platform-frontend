// src/components/ScreenWrapper.js
import React, { useContext, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Platform, StatusBar } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons as Icon } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { NotificationContext } from '../context/NotificationContext'; // ✅ Importer

const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

const SCREENS_WITHOUT_HEADER = [
  'Login',
  'Register',
  'QRCode',
];

export default function ScreenWrapper({ children, title, showHeader = true }) {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useContext(AuthContext);
  
  // ✅ Utiliser le Context au lieu de l'état local
  const { unreadCount, messageUnreadCount, refreshCounts } = useContext(NotificationContext);

  const shouldShowHeader = showHeader && !SCREENS_WITHOUT_HEADER.includes(route.name);

  useEffect(() => {
    if (!shouldShowHeader) return;

    // ✅ Rafraîchir quand l'écran est en focus
    const unsubscribe = navigation.addListener('focus', () => {
      console.log('🔄 Écran en focus - Rafraîchissement des compteurs');
      refreshCounts();
    });

    return unsubscribe;
  }, [shouldShowHeader, navigation, refreshCounts]);

  const displayTitle = title || route.name;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor={APP_GREEN} barStyle="light-content" />
      
      <View style={styles.container}>
        {shouldShowHeader && (
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {displayTitle}
            </Text>

            <View style={styles.headerIcons}>
              {/* Bouton Notifications avec badge */}
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => navigation.navigate('Events', { screen: 'Notifications' })}
                activeOpacity={0.7}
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

              {/* Bouton Messages avec badge */}
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => navigation.navigate('MessagesList')}
                activeOpacity={0.7}
              >
                <Icon name="chatbubble-ellipses-outline" size={26} color="#fff" />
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
                activeOpacity={0.7}
              >
                <Text style={styles.profileLetter}>
                  {user?.first_name?.[0]?.toUpperCase() || 
                   user?.username?.[0]?.toUpperCase() || 
                   'U'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.content}>
          {children}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_GREEN,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: LIGHT_GREEN_BG,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 20,
    backgroundColor: APP_GREEN,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    minHeight: 70,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#fff",
    flex: 1,
    marginRight: 10,
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconButton: {
    marginRight: 15,
    padding: 8,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 3,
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
    elevation: 2,
  },
  profileLetter: {
    color: APP_GREEN,
    fontWeight: "bold",
    fontSize: 18,
  },
  content: {
    flex: 1,
  },
});