// src/components/CreateTicketModal.js
import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

export default function CreateTicketModal({ 
  eventId, 
  onClose, 
  onSave, 
  visible,
  mode = 'create', // 'create' ou 'restock'
  existingTicket = null // Les données du billet existant à réapprovisionner
}) {
  const [tickets, setTickets] = useState([
    { nom_type: '', prix: '', quantite_disponible: '', description: '', isGratuit: false }
  ]);

  // Pré-remplir le formulaire si mode réapprovisionnement
  useEffect(() => {
    if (mode === 'restock' && existingTicket) {
      setTickets([{
        nom_type: existingTicket.nom_type,
        prix: existingTicket.prix.toString(),
        quantite_disponible: '', // Seulement ce champ reste vide
        description: existingTicket.description || '',
        isGratuit: existingTicket.prix === 0,
        id: existingTicket.id // Garder l'ID pour la mise à jour
      }]);
    } else {
      // Réinitialiser pour le mode création
      setTickets([
        { nom_type: '', prix: '', quantite_disponible: '', description: '', isGratuit: false }
      ]);
    }
  }, [mode, existingTicket, visible]);

  const ajouterTicket = () => {
    setTickets([...tickets, { nom_type: '', prix: '', quantite_disponible: '', description: '', isGratuit: false }]);
  };

  const supprimerTicket = (index) => {
    if (tickets.length === 1) {
      Alert.alert("Info", "Il faut au moins un type de billet");
      return;
    }
    const newTickets = tickets.filter((_, i) => i !== index);
    setTickets(newTickets);
  };

  const updateTicket = (index, field, value) => {
    const newTickets = [...tickets];
    newTickets[index][field] = value;
    
    if (field === 'isGratuit' && value === true) {
      newTickets[index].prix = '0';
    }
    
    setTickets(newTickets);
  };

  const validerEtEnregistrer = () => {
    for (let i = 0; i < tickets.length; i++) {
      const ticket = tickets[i];
      if (!ticket.nom_type.trim()) {
        Alert.alert("Erreur", `Le nom du billet ${i + 1} est obligatoire`);
        return;
      }
      if (ticket.prix === '' || isNaN(ticket.prix)) {
        Alert.alert("Erreur", `Le prix du billet ${i + 1} est invalide`);
        return;
      }
      if (!ticket.quantite_disponible || parseInt(ticket.quantite_disponible) < 1) {
        Alert.alert("Erreur", `La quantité du billet ${i + 1} doit être au moins 1`);
        return;
      }
    }

    const ticketsFormates = tickets.map(t => ({
      ...(t.id && { id: t.id }), // Inclure l'ID si c'est un réapprovisionnement
      nom_type: t.nom_type.trim(),
      prix: parseFloat(t.prix),
      quantite_disponible: parseInt(t.quantite_disponible),
      description: t.description.trim() || '',
    }));

    const message = mode === 'restock' 
      ? `${ticketsFormates[0].quantite_disponible} places ajoutées avec succès ! 🎟️`
      : "Billets créés avec succès ! 🎟️";

    Alert.alert(
      "Succès",
      message,
      [
        {
          text: "Ok",
          onPress: () => {
            onSave(ticketsFormates, mode);
            onClose();
          }     
        }
      ]
    );
  };

  const annulerEtFermer = () => {
    const actionText = mode === 'restock' ? "l'ajout de places" : "la création des billets";
    Alert.alert(
      "Annuler",
      `Voulez-vous vraiment annuler ${actionText} ?`,
      [
        { text: "Non", style: "cancel" },
        { text: "Oui", onPress: onClose }
      ]
    );
  };

  const isRestockMode = mode === 'restock';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={annulerEtFermer}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {isRestockMode ? 'Ajouter des places' : 'Créer des billets'}
            </Text>
            <TouchableOpacity onPress={annulerEtFermer}>
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.infoText}>
              {isRestockMode 
                ? '📦 Ajoutez des places pour ce type de billet'
                : '💡 Créez différents types de billets (VIP, Standard, Gratuit, etc.)'
              }
            </Text>

            {tickets.map((ticket, index) => (
              <View key={index} style={styles.ticketCard}>
                {!isRestockMode && (
                  <View style={styles.ticketHeader}>
                    <Text style={styles.ticketNumber}>Billet {index + 1}</Text>
                    {tickets.length > 1 && (
                      <TouchableOpacity onPress={() => supprimerTicket(index)}>
                        <Ionicons name="trash-outline" size={22} color="#F44336" />
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <Text style={styles.label}>Nom du billet *</Text>
                <TextInput
                  style={[styles.input, isRestockMode && styles.inputDisabled]}
                  placeholder="Ex: VIP, Standard, Gratuit..."
                  placeholderTextColor="#999"
                  value={ticket.nom_type}
                  onChangeText={(text) => updateTicket(index, 'nom_type', text)}
                  editable={!isRestockMode}
                />

                {!isRestockMode && (
                  <TouchableOpacity 
                    style={styles.checkboxContainer}
                    onPress={() => updateTicket(index, 'isGratuit', !ticket.isGratuit)}
                  >
                    <Ionicons 
                      name={ticket.isGratuit ? "checkbox" : "square-outline"} 
                      size={24} 
                      color={ticket.isGratuit ? APP_GREEN : '#999'} 
                    />
                    <Text style={styles.checkboxLabel}>Billet gratuit</Text>
                  </TouchableOpacity>
                )}

                {(!ticket.isGratuit || isRestockMode) && (
                  <>
                    <Text style={styles.label}>Prix (FCFA) *</Text>
                    <TextInput
                      style={[styles.input, isRestockMode && styles.inputDisabled]}
                      placeholder="0"
                      placeholderTextColor="#999"
                      keyboardType="numeric"
                      value={ticket.prix}
                      onChangeText={(text) => updateTicket(index, 'prix', text)}
                      editable={!isRestockMode}
                    />
                  </>
                )}

                <Text style={styles.label}>
                  {isRestockMode ? 'Nombre de places à ajouter *' : 'Nombre de billets disponibles *'}
                </Text>
                <TextInput
                  style={[styles.input, isRestockMode && styles.inputFocused]}
                  placeholder={isRestockMode ? "Ex: 50" : "Ex: 100"}
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                  value={ticket.quantite_disponible}
                  onChangeText={(text) => updateTicket(index, 'quantite_disponible', text)}
                />

                <Text style={styles.label}>Description (optionnel)</Text>
                <TextInput
                  style={[styles.input, styles.textArea, isRestockMode && styles.inputDisabled]}
                  placeholder="Avantages de ce billet..."
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  value={ticket.description}
                  onChangeText={(text) => updateTicket(index, 'description', text)}
                  editable={!isRestockMode}
                />
              </View>
            ))}

            {!isRestockMode && (
              <TouchableOpacity style={styles.addButton} onPress={ajouterTicket}>
                <Ionicons name="add-circle-outline" size={24} color={APP_GREEN} />
                <Text style={styles.addButtonText}>Ajouter un autre type de billet</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelButton} onPress={annulerEtFermer}>
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={validerEtEnregistrer}>
              <Text style={styles.saveButtonText}>
                {isRestockMode ? 'Ajouter les places' : 'Valider les billets'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '90%',
    maxHeight: '85%',
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    padding: 20,
  },
  infoText: {
    backgroundColor: LIGHT_GREEN_BG,
    padding: 12,
    borderRadius: 8,
    fontSize: 14,
    color: '#333',
    marginBottom: 20,
  },
  ticketCard: {
    backgroundColor: '#F9F9F9',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  ticketNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: APP_GREEN,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  inputDisabled: {
    backgroundColor: '#F5F5F5',
    color: '#666',
  },
  inputFocused: {
    borderColor: APP_GREEN,
    borderWidth: 2,
  },
  textArea: {
    minHeight: 80,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#333',
    marginLeft: 10,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderWidth: 2,
    borderColor: APP_GREEN,
    borderStyle: 'dashed',
    borderRadius: 12,
    marginTop: 10,
  },
  addButtonText: {
    fontSize: 16,
    color: APP_GREEN,
    fontWeight: '600',
    marginLeft: 10,
  },
  footer: {
    flexDirection: 'row',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  cancelButton: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    alignItems: 'center',
    marginRight: 10,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  saveButton: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    backgroundColor: APP_GREEN,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
});