// src/screens/Registration/MyRegistrationsScreen.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { registrationsAPI } from '../../api/axiosConfig';

// 🎨 Couleurs
const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

export default function MyRegistrationsScreen({ navigation }) {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRegistrations = async () => {
    try {
      const data = await registrationsAPI.getMesInscriptions();
      // ✅ CORRECTION : Gérer le cas où data est undefined ou un objet avec results
      setRegistrations(data?.results || data || []);
    } catch (error) {
      console.error('Erreur lors du chargement des inscriptions:', error);
      Alert.alert('Erreur', 'Impossible de charger vos inscriptions');
      setRegistrations([]); // ✅ Définir un tableau vide en cas d'erreur
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRegistrations();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadRegistrations();
  }, []);

  const handleShowQR = async (registration) => {
    try {
      const qrData = await registrationsAPI.getQRCode(registration.id);
      navigation.navigate('QRCode', { qrData, registration });
    } catch (error) {
      console.error('Erreur lors de la récupération du QR code:', error);
      Alert.alert('Erreur', 'Impossible de récupérer le QR code');
    }
  };

  const handleCancelRegistration = (registration) => {
    Alert.alert(
      'Annuler l\'inscription',
      `Voulez-vous vraiment annuler votre inscription à "${registration.event_titre}" ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: () => cancelRegistration(registration.id),
        },
      ]
    );
  };

  const cancelRegistration = async (id) => {
    try {
      await registrationsAPI.annuler(id);
      Alert.alert('Succès', 'Inscription annulée avec succès');
      loadRegistrations();
    } catch (error) {
      console.error('Erreur lors de l\'annulation:', error);
      Alert.alert('Erreur', 'Impossible d\'annuler l\'inscription');
    }
  };

  const getStatusColor = (statut) => {
    switch (statut) {
      case 'confirmed':
        return '#4CAF50';
      case 'pending':
        return '#FF9800';
      case 'cancelled':
        return '#F44336';
      default:
        return '#999';
    }
  };

  const getStatusText = (statut) => {
    switch (statut) {
      case 'confirmed':
        return 'Confirmé';
      case 'pending':
        return 'En attente';
      case 'cancelled':
        return 'Annulé';
      default:
        return statut;
    }
  };

  const renderRegistration = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.eventTitle} numberOfLines={2}>
          {item.event_titre}
        </Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.statut) },
          ]}
        >
          <Text style={styles.statusText}>{getStatusText(item.statut)}</Text>
        </View>
      </View>

      <View style={styles.cardContent}>
        <Text style={styles.ticketInfo}>
          🎫 {item.ticket_nom} - {item.ticket_prix > 0 ? `${item.ticket_prix} FCFA` : 'Gratuit'}
        </Text>
        <Text style={styles.dateInfo}>
          📅 Inscrit le {new Date(item.date_inscription).toLocaleDateString('fr-FR')}
        </Text>
      </View>

      <View style={styles.cardActions}>
        {item.statut === 'confirmed' && (
          <TouchableOpacity
            style={styles.qrButton}
            onPress={() => handleShowQR(item)}
          >
            <Text style={styles.qrButtonText}>📱 Voir QR Code</Text>
          </TouchableOpacity>
        )}

        {item.statut !== 'cancelled' && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => handleCancelRegistration(item)}
          >
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={APP_GREEN} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes inscriptions</Text>
      </View>

      <FlatList
        data={registrations}
        renderItem={renderRegistration}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              Vous n'avez pas encore d'inscription
            </Text>
            <TouchableOpacity
              style={styles.browseButton}
              onPress={() => navigation.navigate('Events')}
            >
              <Text style={styles.browseButtonText}>
                Parcourir les événements
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_GREEN_BG, // Fond gris-vert
  },
  header: {
    backgroundColor: APP_GREEN, // Vert émeraude
    padding: 20,
    paddingTop: 50,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff', // Texte blanc
  },
  list: {
    padding: 15,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 15,
    marginBottom: 15,
    padding: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardContent: {
    marginBottom: 12,
  },
  ticketInfo: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  dateInfo: {
    fontSize: 13,
    color: '#999',
  },
  cardActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
    gap: 10,
  },
  qrButton: {
    flex: 1,
    backgroundColor: APP_GREEN, // Vert émeraude
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  qrButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F44336',
  },
  cancelButtonText: {
    color: '#F44336',
    fontSize: 14,
    fontWeight: 'bold',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: LIGHT_GREEN_BG,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginBottom: 20,
    textAlign: 'center',
  },
  browseButton: {
    backgroundColor: APP_GREEN, // Vert émeraude
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  browseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});