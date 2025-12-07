// src/screens/Registration/RegisterEventScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { registrationsAPI, paymentsAPI } from '../../api/axiosConfig';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '../../components/ScreenWrapper';

const APP_GREEN = '#118186ff';
const LIGHT_GREEN_BG = "#E8F5F5";

export default function RegisterEventScreen({ route, navigation }) {
  const { event, ticket } = route.params;
  const [loading, setLoading] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('card');

  const paymentMethods = [
    { id: 'card', label: 'Carte bancaire', value: 'card', icon: 'card-outline' },
    { id: 'mobile', label: 'Mobile Money', value: 'mobile', icon: 'phone-portrait-outline' },
    { id: 'cash', label: 'Espèces', value: 'cash', icon: 'cash-outline' },
  ];

  const handleRegister = () => {
    Alert.alert(
      'Confirmation',
      `Confirmez-vous votre inscription à "${event.titre}" avec le billet "${ticket.nom_type}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Confirmer', onPress: processRegistration },
      ]
    );
  };

  const processRegistration = async () => {
    setLoading(true);
    try {
      console.log('📝 Création inscription:', { event: event.id, ticket: ticket.id });

      // 1️⃣ Créer l'inscription
      const registration = await registrationsAPI.create({
        event: event.id,
        ticket: ticket.id,
      });

      console.log('✅ Inscription créée:', registration);

      // 2️⃣ Si billet payant, simuler paiement
      if (ticket.prix > 0) {
        const payment = await paymentsAPI.simuler(registration.id, selectedPaymentMethod);
        Alert.alert(
          '✅ Paiement réussi !',
          `Transaction ID: ${payment.payment.transaction_id}\n\nVotre inscription est confirmée.`,
          [
            { 
              text: 'Voir mes inscriptions', 
              onPress: () => {
                // Réinitialiser la navigation et aller à MyRegistrations
                navigation.navigate("MyRegistrations", {
                  screen: "MyRegistrationsList",
                });

              }
            },
          ]
        );
      } else {
        // Billet gratuit
        const message = registration.statut === 'confirmed'
          ? 'Votre inscription a été confirmée ! Vous pouvez maintenant accéder à votre QR code.'
          : 'Votre inscription est en attente de validation par l\'organisateur. Vous recevrez une notification dès qu\'elle sera validée.';
        
        Alert.alert(
          registration.statut === 'confirmed' ? '✅ Inscription confirmée !' : '⏳ En attente de validation',
          message,
          [
            { 
              text: 'Voir mes inscriptions', 
              onPress: () => {
               navigation.navigate("MyRegistrations", {
                 screen: "MyRegistrationsList",
               });

              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('❌ Erreur lors de l\'inscription:', error);
      console.error('Response data:', error.response?.data);
      
      // ✅ GESTION AMÉLIORÉE DES ERREURS
      if (error.response?.status === 400) {
        const errorData = error.response.data;
        
        // Cas 1: Inscription existante
      if (errorData.existing_registration_id) {
           const message = Array.isArray(errorData.detail)
               ? errorData.detail[0]
               : 'Vous avez déjà une inscription active pour cet événement.';

        Alert.alert(
           'Déjà inscrit',
          message,
          [
             {
                  text: 'Voir mes inscriptions',
                onPress: () =>
                  navigation.navigate("MyRegistrations", {
                    screen: "MyRegistrationsList",
                })

              },
              { text: 'OK', onPress: () => navigation.goBack() }
          ]
        );
      }

        // Cas 2: Problème de ticket
        else if (errorData.ticket) {
          Alert.alert(
            'Ticket indisponible',
            errorData.ticket,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        } 
        // Cas 3: Problème d'événement
        else if (errorData.event) {
          Alert.alert(
            'Événement complet',
            errorData.event,
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        } 
        // Cas 4: Autre erreur de validation
        else {
          Alert.alert(
            'Erreur de validation',
            errorData.detail || JSON.stringify(errorData),
            [{ text: 'OK' }]
          );
        }
      } 
      // Erreur d'authentification
      else if (error.response?.status === 401) {
        Alert.alert(
          'Session expirée',
          'Veuillez vous reconnecter',
          [
            {
              text: 'Se connecter',
              onPress: () => navigation.navigate('Login')
            }
          ]
        );
      } 
      // Erreur réseau ou serveur
      else {
        Alert.alert(
          'Erreur',
          'Impossible de se connecter au serveur. Vérifiez votre connexion internet.',
          [{ text: 'OK' }]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString.replace(' ', 'T'));
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <ScreenWrapper title="Inscription">
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Card Événement */}
          <View style={styles.eventCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="calendar" size={24} color={APP_GREEN} />
              <Text style={styles.cardHeaderTitle}>Événement</Text>
            </View>
            <Text style={styles.eventTitle}>{event.titre}</Text>
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <Text style={styles.infoText}>{formatDate(event.date_debut)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={16} color="#666" />
              <Text style={styles.infoText}>{event.lieu}</Text>
            </View>
          </View>

          {/* Card Billet */}
          <View style={styles.ticketCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="ticket" size={24} color={APP_GREEN} />
              <Text style={styles.cardHeaderTitle}>Billet sélectionné</Text>
            </View>
            <View style={styles.ticketInfo}>
              <View style={styles.ticketLeft}>
                <Text style={styles.ticketType}>{ticket.nom_type}</Text>
                {ticket.description && (
                  <Text style={styles.ticketDescription}>{ticket.description}</Text>
                )}
              </View>
              <View style={styles.priceContainer}>
                <Text style={styles.ticketPrice}>
                  {ticket.prix > 0 ? `${ticket.prix}` : 'Gratuit'}
                </Text>
                {ticket.prix > 0 && <Text style={styles.currency}>FCFA</Text>}
              </View>
            </View>
          </View>

          {/* Méthode de paiement (si payant) */}
          {ticket.prix > 0 && (
            <View style={styles.paymentSection}>
              <View style={styles.cardHeader}>
                <Ionicons name="wallet" size={24} color={APP_GREEN} />
                <Text style={styles.cardHeaderTitle}>Méthode de paiement</Text>
              </View>
              {paymentMethods.map((method) => (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.paymentMethod,
                    selectedPaymentMethod === method.value && styles.paymentMethodSelected,
                  ]}
                  onPress={() => setSelectedPaymentMethod(method.value)}
                  activeOpacity={0.7}
                >
                  <View style={styles.paymentLeft}>
                    <Ionicons 
                      name={method.icon} 
                      size={22} 
                      color={selectedPaymentMethod === method.value ? APP_GREEN : '#666'} 
                    />
                    <Text style={[
                      styles.paymentMethodText,
                      selectedPaymentMethod === method.value && styles.paymentMethodTextSelected
                    ]}>
                      {method.label}
                    </Text>
                  </View>
                  <View style={styles.radioCircle}>
                    {selectedPaymentMethod === method.value && (
                      <View style={styles.radioCircleSelected} />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Récapitulatif */}
          <View style={styles.summaryCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="document-text" size={24} color={APP_GREEN} />
              <Text style={styles.cardHeaderTitle}>Récapitulatif</Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Événement</Text>
              <Text style={styles.summaryValue} numberOfLines={2}>{event.titre}</Text>
            </View>
            
            <View style={styles.summaryDivider} />
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Type de billet</Text>
              <Text style={styles.summaryValue}>{ticket.nom_type}</Text>
            </View>
            
            <View style={styles.summaryDivider} />
            
            {ticket.prix > 0 && (
              <>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Mode de paiement</Text>
                  <View style={styles.paymentInfo}>
                    <Ionicons 
                      name={paymentMethods.find((m) => m.value === selectedPaymentMethod)?.icon} 
                      size={16} 
                      color="#666" 
                    />
                    <Text style={styles.summaryValue}>
                      {paymentMethods.find((m) => m.value === selectedPaymentMethod)?.label}
                    </Text>
                  </View>
                </View>
                <View style={styles.summaryDivider} />
              </>
            )}
            
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total à payer</Text>
              <Text style={styles.totalPrice}>
                {ticket.prix > 0 ? `${ticket.prix} FCFA` : 'Gratuit'}
              </Text>
            </View>
          </View>

          {/* Boutons d'action */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={22} color="#fff" />
                <Text style={styles.buttonText}>
                  {ticket.prix > 0 ? 'Payer et confirmer' : 'Confirmer l\'inscription'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.cancelButton} 
            onPress={() => navigation.goBack()} 
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_GREEN_BG,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  eventCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 10,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  ticketCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  ticketInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketLeft: {
    flex: 1,
  },
  ticketType: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  ticketDescription: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  ticketPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_GREEN,
  },
  currency: {
    fontSize: 14,
    color: APP_GREEN,
    marginTop: 2,
  },
  paymentSection: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: '#fafafa',
  },
  paymentMethodSelected: {
    borderColor: APP_GREEN,
    backgroundColor: LIGHT_GREEN_BG,
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentMethodText: {
    fontSize: 16,
    color: '#666',
    marginLeft: 12,
  },
  paymentMethodTextSelected: {
    color: APP_GREEN,
    fontWeight: '600',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleSelected: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: APP_GREEN,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 15,
    marginTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#f0f0f0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: APP_GREEN,
  },
  button: {
    backgroundColor: APP_GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 3,
    shadowColor: APP_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    gap: 10,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    elevation: 0,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
});