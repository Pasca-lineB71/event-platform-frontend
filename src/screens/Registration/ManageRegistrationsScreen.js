// src/screens/Registration/ManageRegistrationsScreen.js
import React, { useState, useEffect, useContext } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, RefreshControl, TextInput } from 'react-native';
import { registrationsAPI, eventsAPI } from '../../api/axiosConfig';
import { AuthContext } from '../../context/AuthContext';
import { Colors } from '../../theme';

const APP_GREEN = Colors?.primary || "#118186ff";
const LIGHT_GREEN_BG = Colors?.lightBackground || "#E8F5F5";

export default function ManageRegistrationsScreen({ route, navigation }) {
  const { eventId } = route.params;
  const { user } = useContext(AuthContext);
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadEventAndRegistrations();
  }, [eventId]);

  const loadEventAndRegistrations = async () => {
    setLoading(true);
    try {
      // Charger l'événement pour vérifier l'organisateur
      const eventData = await eventsAPI.getById(eventId);
      setEvent(eventData);

      // Charger les inscriptions
      const res = await registrationsAPI.getByEvent(eventId);
      const allRegs = res.results || res;
      
      // Filtrer les inscriptions en attente
      const pendingRegs = allRegs.filter(r => r.statut === 'pending');
      setRegistrations(pendingRegs);
      
    } catch (error) {
      console.error('Erreur load registrations:', error);
      Alert.alert('Erreur', 'Impossible de charger les inscriptions.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEventAndRegistrations();
    setRefreshing(false);
  };

  const validateRegistration = async (regId, userName) => {
    // Vérifier si c'est l'organisateur
    if (event && event.organisateur !== user.id
) {
      Alert.alert('Accès refusé', 'Seul l\'organisateur peut valider.');
      return;
    }

    Alert.alert(
      'Confirmer',
      `Voulez-vous valider l'inscription de ${userName} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Valider', 
          onPress: async () => {
            try {
              await registrationsAPI.confirmer(regId);
              Alert.alert('✅ Succès', 'Inscription validée ! Le participant a été notifié.');
              loadEventAndRegistrations(); // Refresh liste
            } catch (error) {
              console.error('Erreur validation:', error);
              Alert.alert('Erreur', 'Impossible de valider l\'inscription.');
            }
          }
        }
      ]
    );
  };

  const refuseRegistration = async (regId, userName) => {
    // Vérifier si c'est l'organisateur
    if (event && event.organisateur !== user.id) {
      Alert.alert('Accès refusé', 'Seul l\'organisateur peut refuser.');
      return;
    }

    Alert.prompt(
      'Refuser l\'inscription',
      `Voulez-vous refuser l'inscription de ${userName} ?\n\nVous pouvez donner une raison (optionnel) :`,
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Refuser', 
          style: 'destructive',
          onPress: async (raison) => {
            try {
              await registrationsAPI.refuser(regId, raison);
              Alert.alert('❌ Refusé', 'Inscription refusée. Le participant a été notifié.');
              loadEventAndRegistrations(); // Refresh liste
            } catch (error) {
              console.error('Erreur refus:', error);
              Alert.alert('Erreur', 'Impossible de refuser l\'inscription.');
            }
          }
        }
      ],
      'plain-text'
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.info}>
        <Text style={styles.userName}>👤 {item.user_nom || 'Utilisateur'}</Text>
        <Text style={styles.billet}>🎫 {item.ticket_nom}</Text>
        <Text style={styles.prix}>💰 {item.ticket_prix} FCFA</Text>
        <Text style={styles.dateInsc}>
          📅 Inscrit le {new Date(item.date_inscription).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          })}
        </Text>
      </View>
      
      {event && event.organisateur === user.id ?  (
        <View style={styles.buttons}>
          <TouchableOpacity 
            style={styles.validateBtn} 
            onPress={() => validateRegistration(item.id, item.user_nom)}
          >
            <Text style={styles.btnText}>✅ Valider</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.refuseBtn} 
            onPress={() => refuseRegistration(item.id, item.user_nom)}
          >
            <Text style={styles.btnText}>❌ Refuser</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Text style={styles.noAccess}>Accès limité</Text>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={APP_GREEN} />
        <Text style={styles.loadingText}>Chargement des inscriptions...</Text>
      </View>
    );
  }

  // Vérifier si l'utilisateur est bien l'organisateur
  if (event && event.organisateur !== user.id) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>🚫</Text>
        <Text style={styles.errorSubtext}>Vous n'êtes pas l'organisateur de cet événement</Text>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📋 Inscriptions en attente</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{registrations.length}</Text>
        </View>
      </View>

      <FlatList
        data={registrations}
        keyExtractor={item => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>Aucune inscription en attente</Text>
            <Text style={styles.emptySubtext}>Toutes les inscriptions ont été traitées</Text>
          </View>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={APP_GREEN} />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: LIGHT_GREEN_BG 
  },
  center: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: 20
  },
  loadingText: { 
    marginTop: 10, 
    color: '#666',
    fontSize: 16
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: { 
    fontSize: 20, 
    fontWeight: 'bold',
    color: APP_GREEN
  },
  badge: {
    backgroundColor: APP_GREEN,
    borderRadius: 20,
    minWidth: 35,
    height: 35,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  badgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContent: {
    padding: 15,
  },
  card: { 
    backgroundColor: '#fff', 
    padding: 15, 
    marginBottom: 12, 
    borderRadius: 12, 
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  info: { 
    marginBottom: 12,
  },
  userName: { 
    fontSize: 17, 
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6
  },
  billet: { 
    fontSize: 15, 
    color: '#666',
    marginBottom: 4
  },
  prix: {
    fontSize: 15,
    color: APP_GREEN,
    fontWeight: '600',
    marginBottom: 4
  },
  dateInsc: { 
    fontSize: 13, 
    color: '#999',
    marginTop: 4
  },
  buttons: { 
    flexDirection: 'row', 
    gap: 10 
  },
  validateBtn: { 
    backgroundColor: '#4caf50', 
    padding: 12, 
    borderRadius: 8, 
    flex: 1,
    alignItems: 'center'
  },
  refuseBtn: { 
    backgroundColor: '#f44336', 
    padding: 12, 
    borderRadius: 8, 
    flex: 1,
    alignItems: 'center'
  },
  btnText: { 
    color: 'white', 
    fontWeight: 'bold',
    fontSize: 14
  },
  noAccess: { 
    color: '#999', 
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 10
  },
  emptyContainer: { 
    alignItems: 'center', 
    marginTop: 80,
    padding: 20
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 15
  },
  emptyText: { 
    textAlign: 'center', 
    color: '#666', 
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8
  },
  emptySubtext: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14
  },
  errorText: {
    fontSize: 60,
    marginBottom: 15
  },
  errorSubtext: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20
  },
  backButton: {
    backgroundColor: APP_GREEN,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  }
});