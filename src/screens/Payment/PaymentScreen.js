// src/screens/Payment/PaymentScreen.js
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { paymentsAPI } from '../../api/axiosConfig';

export default function PaymentScreen({ route, navigation }) {
  const { registrationId, amount } = route.params;
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState('card');

  const paymentMethods = [
    { id: 'card', label: '💳 Carte bancaire', value: 'card' },
    { id: 'mobile', label: '📱 Mobile Money', value: 'mobile' },
    { id: 'cash', label: '💵 Espèces', value: 'cash' },
  ];

  const handlePayment = async () => {
    setLoading(true);
    try {
      const payment = await paymentsAPI.simuler(registrationId, method);

      Alert.alert(
        'Paiement réussi',
        `Transaction ID : ${payment.payment.transaction_id}`,
        [
          {
            text: 'Voir mes inscriptions',
            onPress: () => navigation.navigate('MyRegistrations'),
          },
        ]
      );
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Le paiement a échoué.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.amount}>Montant à payer : {amount} FCFA</Text>

      <Text style={styles.sectionTitle}>Méthode de paiement</Text>
      {paymentMethods.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[
            styles.method,
            method === item.value && styles.methodSelected,
          ]}
          onPress={() => setMethod(item.value)}
        >
          <Text style={styles.methodText}>{item.label}</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handlePayment}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Payer maintenant</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  amount: { fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  sectionTitle: { fontSize: 16, marginBottom: 10 },
  method: {
    padding: 15,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    marginBottom: 10,
  },
  methodSelected: {
    backgroundColor: '#007AFF22',
    borderColor: '#007AFF',
  },
  methodText: { fontSize: 16 },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginTop: 30,
  },
  buttonDisabled: { backgroundColor: '#aaa' },
  buttonText: { color: '#fff', textAlign: 'center', fontSize: 16 },
});
