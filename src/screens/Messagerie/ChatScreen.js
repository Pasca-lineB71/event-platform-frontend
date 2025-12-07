import React, { useEffect, useState, useContext, useRef } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform,
  ActivityIndicator,
  Keyboard
} from 'react-native';
import { AuthContext } from '../../context/AuthContext';
import { NotificationContext } from '../../context/NotificationContext'; 
import messagesAPI from '../../../services/messagesApi';

export default function ChatScreen({ route }) {
  const { user } = useContext(AuthContext);
  const { refreshCounts } = useContext(NotificationContext);
  const { receiver, messageAuto } = route.params; 
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState(messageAuto || '');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [inputHeight, setInputHeight] = useState(50);
  const flatListRef = useRef(null);
  const inputRef = useRef(null);
  const hasMarkedAsRead = useRef(false); // ✅ Pour éviter de marquer plusieurs fois

  // ✅ Gestion du clavier
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );
    
    const keyboardDidHideListener = Keyboard.addListener(
      'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // ✅ Focus automatique sur l'input si messageAuto existe
  useEffect(() => {
    if (messageAuto && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 500);
    }
  }, [messageAuto]);

  // ✅ Fonction pour marquer les messages comme lus
  const markAllMessagesAsRead = async (messagesList) => {
    try {
      console.log('🔍 === DÉBUT MARQUAGE ===');
      console.log('Nombre total de messages:', messagesList.length);
      console.log('User ID:', user.id);
      console.log('Receiver ID:', receiver.id);
      
      if (!messagesList || messagesList.length === 0) {
        console.log('📭 Aucun message à traiter');
        return;
      }
      
      // ✅ Trouver les messages non lus reçus
      const unreadMessages = messagesList.filter(msg => {
        // Gérer toutes les structures possibles
        const senderId = msg.de || msg.expediteur;
        const receiverId = msg.vers || msg.destinataire;
        const isRead = msg.lu !== undefined ? msg.lu : msg.est_lu;
        
        // Vous êtes le destinataire ET le message n'est pas lu
        const isReceivedByMe = receiverId === user.id;
        const isUnread = !isRead;
        
        console.log(`  Message ${msg.id}:`, {
          de: senderId,
          vers: receiverId,
          lu: isRead,
          isReceivedByMe,
          isUnread,
          shouldMark: isReceivedByMe && isUnread
        });
        
        return isReceivedByMe && isUnread;
      });

      if (unreadMessages.length === 0) {
        console.log('📭 Aucun message non lu à marquer');
        return;
      }

      console.log(`📬 ${unreadMessages.length} message(s) à marquer comme lu(s)`);
      console.log('IDs à marquer:', unreadMessages.map(m => m.id));

      // Marquer chaque message comme lu
      const results = await Promise.allSettled(
        unreadMessages.map(msg => {
          console.log(`  📝 Marquage message ${msg.id}...`);
          return messagesAPI.markAsRead(msg.id);
        })
      );

      // Vérifier les résultats
      const success = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;
      
      if (success > 0) {
        console.log(`✅ ${success} message(s) marqué(s) comme lus`);
      }
      if (failed > 0) {
        console.log(`⚠️ ${failed} échec(s)`);
        results.forEach((r, i) => {
          if (r.status === 'rejected') {
            console.log(`  ❌ Message ${unreadMessages[i].id}:`, r.reason?.message);
          }
        });
      }
      
      console.log('🔄 Rafraîchissement des compteurs...');
      await refreshCounts();
      
      console.log('🔄 Rechargement des messages...');
      await loadMessages();
      
      console.log('🏁 === FIN MARQUAGE ===');
      
    } catch (error) {
      console.log('❌ Erreur marquage messages comme lus:', error);
    }
  };

  const loadMessages = async () => {
    try {
      const data = await messagesAPI.getMessages(receiver.id);
      const messagesList = data?.results || data || [];
      
      if (!Array.isArray(messagesList)) {
        console.warn('⚠️ Format messages inattendu:', typeof messagesList);
        setMessages([]);
        return;
      }
      
      console.log('💬 Messages chargés:', messagesList.length, 'messages');
      console.log('👤 Utilisateur connecté:', user.id);
      console.log('👥 En conversation avec:', receiver.id);
      
      // Afficher chaque message
      messagesList.forEach((msg, i) => {
        const senderId = msg.de || msg.expediteur;
        const receiverId = msg.vers || msg.destinataire;
        const isRead = msg.lu !== undefined ? msg.lu : msg.est_lu;
        
        console.log(`  [${i+1}] Message ${msg.id}:`, {
          contenu: msg.contenu?.substring(0, 30),
          de: senderId,
          vers: receiverId,
          lu: isRead
        });
      });
      
      // Compter les messages non lus
      const unreadCount = messagesList.filter(msg => {
        const receiverId = msg.vers || msg.destinataire;
        const isRead = msg.lu !== undefined ? msg.lu : msg.est_lu;
        
        return receiverId === user.id && !isRead;
      }).length;
      
      if (unreadCount > 0) {
        console.log('📬 Messages non lus:', unreadCount);
      }
      
      setMessages(messagesList);
      
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
      // ✅ Marquer comme lu après chargement (une seule fois)
      if (!hasMarkedAsRead.current && unreadCount > 0) {
        hasMarkedAsRead.current = true;
        console.log('⏰ Déclenchement timer de marquage...');
        setTimeout(() => {
          console.log('⏰ Timer expiré : Marquage des messages comme lus');
          markAllMessagesAsRead(messagesList);
        }, 2000);
      }
      
    } catch (error) {
      console.error('❌ Erreur chargement messages:', error.message);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Chargement initial et polling
  useEffect(() => {
    loadMessages();

    // Polling toutes les 5 secondes
    const interval = setInterval(() => {
      loadMessages();
      refreshCounts();
    }, 5000);

    return () => {
      clearInterval(interval);
      hasMarkedAsRead.current = false; // Reset pour la prochaine fois
    };
  }, [receiver.id]); // Dépend uniquement du receiver

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    const messageToSend = newMessage.trim();
    setNewMessage('');
    setInputHeight(50);
    setSending(true);

    // Affichage optimiste
    const tempMessage = {
      id: `temp-${Date.now()}`,
      contenu: messageToSend,
      expediteur: user.id,
      de: user.id,
      destinataire: receiver.id,
      vers: receiver.id,
      date_envoi: new Date().toISOString(),
      est_lu: true,
      lu: true,
      isTemporary: true,
    };
    
    setMessages(prev => [...prev, tempMessage]);
    
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const response = await messagesAPI.sendMessage({
        destinataire: receiver.id,
        contenu: messageToSend,
      });
      
      console.log('✅ Message envoyé, réponse API:', response);
      
      // Recharger les messages
      await loadMessages();
      
      // Rafraîchir les compteurs
      refreshCounts();
      
    } catch (error) {
      console.error('❌ Erreur envoi message:', error.message);
      console.error('📄 Détails:', error.response?.data);
      
      setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
      setNewMessage(messageToSend);
      alert('Erreur lors de l\'envoi du message');
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }) => {
    // Gérer toutes les structures possibles
    const senderId = item.de || item.expediteur?.id || item.expediteur || item.sender;
    const isMyMessage = senderId === user.id;
    const messageContent = item.contenu || item.content || item.message || '';

    return (
      <View style={[
        styles.messageBubble, 
        isMyMessage ? styles.myMessage : styles.theirMessage
      ]}>
        <Text style={[
          styles.messageText,
          isMyMessage ? styles.myMessageText : styles.theirMessageText
        ]}>
          {messageContent}
        </Text>
        <Text style={styles.timestamp}>
          {new Date(item.date_envoi || item.created_at).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#118186ff" />
        <Text style={styles.loadingText}>Chargement de la conversation...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: '#f5f5f5' }} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.chatContainer}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>💬 Aucun message</Text>
            <Text style={styles.emptySubText}>Commencez la conversation !</Text>
          </View>
        }
      />
      
      <View style={[
        styles.inputContainer,
        Platform.OS === 'android' && keyboardHeight > 0 && {
          marginBottom: keyboardHeight - 20
        }
      ]}>
        <TextInput
          ref={inputRef}
          style={[styles.input, { height: Math.max(50, inputHeight) }]}
          placeholder="Écrire un message..."
          placeholderTextColor="#999"
          value={newMessage}
          onChangeText={setNewMessage}
          onContentSizeChange={(e) => {
            const newHeight = e.nativeEvent.contentSize.height;
            setInputHeight(Math.min(newHeight + 20, 120));
          }}
          onFocus={() => {
            setTimeout(() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }, 100);
          }}
          multiline
          maxLength={500}
          editable={!sending}
          textAlignVertical="center"
        />
        <TouchableOpacity 
          style={[
            styles.sendButton,
            (!newMessage.trim() || sending) && styles.sendButtonDisabled
          ]} 
          onPress={handleSend}
          disabled={!newMessage.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.sendButtonText}>📤</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  chatContainer: { 
    padding: 10,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 18,
    color: '#999',
    marginBottom: 5,
  },
  emptySubText: {
    fontSize: 14,
    color: '#bbb',
  },
  messageBubble: { 
    padding: 12, 
    borderRadius: 15, 
    marginVertical: 5, 
    maxWidth: '80%',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  myMessage: { 
    backgroundColor: '#118186ff', 
    alignSelf: 'flex-end',
    borderBottomRightRadius: 3,
  },
  theirMessage: { 
    backgroundColor: '#fff', 
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 3,
  },
  messageText: { 
    fontSize: 15,
    lineHeight: 20,
  },
  myMessageText: {
    color: 'white',
  },
  theirMessageText: {
    color: '#333',
  },
  timestamp: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputContainer: { 
    flexDirection: 'row', 
    padding: 10, 
    borderTopWidth: 1, 
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    alignItems: 'flex-end',
  },
  input: { 
    flex: 1, 
    borderWidth: 1, 
    borderColor: '#ddd', 
    borderRadius: 20, 
    paddingHorizontal: 15,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 50,
    maxHeight: 120,
    fontSize: 15,
    backgroundColor: '#f9f9f9',
    textAlignVertical: 'top',
  },
  sendButton: { 
    backgroundColor: '#118186ff', 
    borderRadius: 25, 
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.5,
  },
  sendButtonText: {
    fontSize: 20,
  },
});