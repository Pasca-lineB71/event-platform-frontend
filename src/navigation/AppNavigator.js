// src/navigation/AppNavigator.js
import React, { useContext } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AuthContext } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

// Auth Screens
import LoginScreen from '../screens/Auth/LoginScreen';
import RegisterScreen from '../screens/Auth/RegisterScreen';

// Event Screens
import EventListScreen from '../screens/Events/EventListScreen';
import EventDetailScreen from '../screens/Events/EventDetailScreen';
import MyEventsScreen from '../screens/Events/MyEventsScreen';
import CreateEventScreen from '../screens/Events/CreateEventScreen';

// Registration Screens
import RegisterEventScreen from '../screens/Registration/RegisterEventScreen';
import MyRegistrationsScreen from '../screens/Registration/MyRegistrationsScreen';
import QRCodeScreen from '../screens/Registration/QRCodeScreen';

// Payment Screens
import PaymentScreen from '../screens/Payment/PaymentScreen';

// Notifications Screen
import NotificationsScreen from '../screens/Notifications/NotificationsScreen';

// Messagerie Screen
import ChatScreen from '../screens/Messagerie/ChatScreen';

import ManageRegistrationsScreen from '../screens/Registration/ManageRegistrationsScreen';


// 🎨 Couleurs
const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Auth Stack
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// Events Stack - Version simplifiée
function EventsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: APP_GREEN },
        headerTintColor: 'white',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen
        name="EventList"
        component={EventListScreen}
        options={{ headerShown: false }} // Le CustomHeader remplace le header natif
      />

      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{ title: 'Détails de l\'évènement' }}
      />

      <Stack.Screen
        name="ManageRegistrations"
        component={ManageRegistrationsScreen}
        options={{ title: 'Gérer les inscriptions' }}
      />

      <Stack.Screen
        name="CreateEvent"
        component={CreateEventScreen}
        options={{ title: 'Créer un évènement' }}
      />

      <Stack.Screen
        name="RegisterEvent"
        component={RegisterEventScreen}
        options={{ title: 'Inscription' }}
      />

      <Stack.Screen 
        name="Payment" 
        component={PaymentScreen} 
        options={{ title: 'Paiement' }} 
      />

      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({ route }) => ({ title: route.params?.receiver?.username || 'Chat' })}
      />

    
      <Stack.Screen
        name="MessagesList"
        component={require('../screens/Messagerie/MessagesScreen').default}
        options={{ title: 'Mes messages' }}
      />

      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: 'Notifications' }}
      />

      <Stack.Screen
        name="Profile"
        component={require('../screens/Profile/ProfileScreen').default}
        options={{ title: 'Profil' }}
      />
    </Stack.Navigator>
  );
}

// Registrations Stack
function RegistrationsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: APP_GREEN },
        headerTintColor: 'white',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen
        name="MyRegistrationsList"
        component={MyRegistrationsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="QRCode" 
        component={QRCodeScreen} 
        options={{ title: 'QR Code', presentation: 'modal' }} 
      />
    </Stack.Navigator>
  );
}

// Main Tabs
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: APP_GREEN,
        tabBarInactiveTintColor: '#999',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: LIGHT_GREEN_BG,
        },
      }}
    >
      <Tab.Screen
        name="Events"
        component={EventsStack}
        options={{
          title: 'Évènements',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar" size={size} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="MyEvents"
        component={MyEventsScreen}
        options={{
          title: 'Mes évènements',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="list" size={size} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="MyRegistrations"
        component={RegistrationsStack}
        options={{
          title: 'Mes billets',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="ticket-outline" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

// Navigation principale
export default function AppNavigator() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={APP_GREEN} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}