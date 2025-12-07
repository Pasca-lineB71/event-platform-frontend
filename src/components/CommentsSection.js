// src/components/CommentsSection.js

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  Alert,
} from 'react-native';
import { commentsAPI } from '../api/axiosConfig';

export default function CommentsSection({ eventId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  // Charger les commentaires
  const loadComments = async () => {
    setLoading(true);
    try {
      const data = await commentsAPI.getByEvent(eventId);
      
      // 🔍 LOGS DE DÉBOGAGE
      console.log('📝 === COMMENTAIRES REÇUS ===');
      console.log('Type de data:', typeof data);
      console.log('Est un tableau?', Array.isArray(data));
      console.log('Data complète:', JSON.stringify(data, null, 2));
      
      // Gérer les deux formats possibles
      const commentsList = Array.isArray(data) ? data : (data.results || []);
      
      console.log('Nombre de commentaires:', commentsList.length);
      setComments(commentsList);
    } catch (error) {
      console.error('❌ Erreur chargement commentaires:', error);
      console.error('Response:', error.response?.data);
      Alert.alert("Erreur", "Impossible de charger les commentaires.");
    } finally {
      setLoading(false);
    }
  };

  // Ajouter un commentaire
  const sendComment = async () => {
    if (!message.trim()) {
      Alert.alert("Attention", "Veuillez écrire un commentaire.");
      return;
    }

    setSending(true);
    try {
      console.log('📤 Envoi du commentaire:', {
        event: eventId,
        contenu: message,
      });

      const newComment = await commentsAPI.create({
        event: eventId,
        contenu: message,
      });

      console.log('✅ Commentaire créé:', newComment);

      setMessage("");
      
      // Recharger les commentaires après ajout
      await loadComments();
      
      Alert.alert("Succès", "Commentaire publié ! 💬");
    } catch (error) {
      console.error('❌ Erreur envoi commentaire:', error);
      console.error('Response:', error.response?.data);
      Alert.alert("Erreur", "Impossible d'ajouter le commentaire.");
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, [eventId]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Commentaires ({comments.length})</Text>

      {loading ? (
        <ActivityIndicator style={{ marginVertical: 20 }} />
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
          style={{ maxHeight: 300 }}
          ListEmptyComponent={
            <Text style={styles.empty}>Aucun commentaire pour le moment. Soyez le premier ! 💬</Text>
          }
          renderItem={({ item }) => (
            <View style={styles.comment}>
              <Text style={styles.author}>
                👤 {item.user_nom || 'Utilisateur'}
              </Text>
              <Text style={styles.content}>{item.contenu}</Text>
              <Text style={styles.date}>
                {item.date_creation 
                  ? new Date(item.date_creation).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : 'À l\'instant'}
              </Text>
            </View>
          )}
        />
      )}

      {/* Champ et bouton d'ajout */}
      <View style={styles.inputContainer}>
        <TextInput
          value={message}
          onChangeText={setMessage}
          placeholder="Écrire un commentaire..."
          placeholderTextColor="#999"
          style={styles.input}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.button, (sending || !message.trim()) && styles.disabledButton]}
          onPress={sendComment}
          disabled={sending || !message.trim()}
        >
          {sending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Publier</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    marginTop: 20,
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 12,
  },
  title: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    marginBottom: 15,
    color: '#333',
  },
  empty: { 
    textAlign: 'center', 
    color: '#999', 
    marginVertical: 20,
    fontStyle: 'italic',
  },
  comment: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#118186ff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  author: { 
    fontWeight: 'bold', 
    marginBottom: 6,
    color: '#118186ff',
    fontSize: 14,
  },
  content: { 
    fontSize: 15,
    color: '#333',
    lineHeight: 20,
  },
  date: { 
    fontSize: 11, 
    color: '#999', 
    marginTop: 8,
    fontStyle: 'italic',
  },
  inputContainer: {
    marginTop: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#fff',
    fontSize: 15,
    minHeight: 60,
  },
  button: {
    backgroundColor: '#118186ff',
    padding: 14,
    borderRadius: 10,
    marginTop: 10,
    alignItems: 'center',
  },
  disabledButton: { 
    backgroundColor: '#ccc',
  },
  buttonText: { 
    color: '#fff', 
    textAlign: 'center', 
    fontWeight: 'bold',
    fontSize: 16,
  },
});