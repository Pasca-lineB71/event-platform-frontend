import React, { useEffect, useState, useContext } from "react";
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator,
  RefreshControl,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import messagesApi from "../../../services/messagesApi";
import { AuthContext } from "../../context/AuthContext";
import { NotificationContext } from "../../context/NotificationContext";

const APP_GREEN = "#118186ff";

export default function MessagesScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const { refreshCounts } = useContext(NotificationContext); 
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { 
    loadConversations(); 
    
    // Rafraîchir quand on revient sur l'écran
    const unsubscribe = navigation.addListener('focus', () => {
      loadConversations();
      refreshCounts();
    });
    
    return unsubscribe;
  }, [navigation, refreshCounts]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      
      const conversationsList = await messagesApi.getConversations();
      
      if (!Array.isArray(conversationsList)) {
        console.warn('⚠️ Format conversations inattendu:', typeof conversationsList);
        setConversations([]);
        return;
      }
      
      console.log('💬 Conversations chargées:', conversationsList.length);
      setConversations(conversationsList);
      
    } catch (e) {
      console.error("❌ Erreur chargement conversations:", e.message);
      setConversations([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadConversations();
    refreshCounts();
  };

  const openChat = (conversation) => {
    navigation.navigate("Chat", { 
      receiver: {
        id: conversation.user_id,
        username: conversation.username,
      }
    });
     setTimeout(() => {
      console.log('🔄 Rafraîchissement après ouverture du chat');
      refreshCounts();
    }, 1000);
  };

  // ✅ Menu contextuel avec les deux options
  const showDeleteOptions = (conversation) => {
    const lastMessage = conversation.last_message;
    const isMyMessage = lastMessage.expediteur === user.id;
    
    Alert.alert(
      "Options de suppression",
      `Conversation avec ${conversation.username}`,
      [
        {
          text: "Supprimer ce message",
          onPress: () => deleteLastMessage(conversation),
          style: "default"
        },
        {
          text: "Supprimer toute la conversation",
          onPress: () => deleteConversation(conversation),
          style: "destructive"
        },
        {
          text: "Annuler",
          style: "cancel"
        }
      ]
    );
  };

  // ✅ Supprimer uniquement le dernier message
  const deleteLastMessage = (conversation) => {
    const lastMessage = conversation.last_message;
    const isMyMessage = lastMessage.expediteur === user.id;
    
    Alert.alert(
      "Supprimer ce message",
      isMyMessage 
        ? "Voulez-vous supprimer votre message ?" 
        : `Voulez-vous supprimer le message de ${conversation.username} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              console.log('🗑️ Suppression du message ID:', lastMessage.id);
              await messagesApi.deleteMessage(lastMessage.id);
              
              console.log('✅ Message supprimé avec succès');
              loadConversations();
              
            } catch (error) {
              console.error("❌ Erreur suppression message:", error);
              Alert.alert("Erreur", "Impossible de supprimer le message");
            }
          }
        }
      ]
    );
  };

  // ✅ Supprimer toute la conversation
  const deleteConversation = (conversation) => {
    Alert.alert(
      "Supprimer la conversation",
      `Voulez-vous supprimer TOUS les messages avec ${conversation.username} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Tout supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              console.log('🗑️ Suppression conversation avec user ID:', conversation.user_id);
              await messagesApi.deleteConversation(conversation.user_id);
              
              console.log('✅ Conversation supprimée avec succès');
              loadConversations();
              
            } catch (error) {
              console.error("❌ Erreur suppression conversation:", error);
              Alert.alert("Erreur", "Impossible de supprimer la conversation");
            }
          }
        }
      ]
    );
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays === 1) return "Hier";
    if (diffDays < 7) return `Il y a ${diffDays}j`;
    
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: diffDays > 365 ? 'numeric' : undefined
    });
  };

  // Écran de chargement
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={APP_GREEN} />
        <Text style={styles.loadingText}>Chargement des conversations...</Text>
      </View>
    );
  }

  // Écran vide
  if (conversations.length === 0) {
    return (
      <View style={styles.center}>
        <Ionicons name="chatbubbles-outline" size={80} color="#ccc" />
        <Text style={styles.emptyTitle}>Aucune conversation</Text>
        <Text style={styles.emptySubtitle}>
          Commencez à échanger avec les organisateurs d'événements
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={conversations}
      contentContainerStyle={{ padding: 15, paddingBottom: 30 }}
      keyExtractor={(item) => item.user_id.toString()}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[APP_GREEN]} />
      }
      renderItem={({ item }) => {
        const lastMessage = item.last_message;
        const isMyMessage = lastMessage.expediteur === user.id;
        
        return (
          <TouchableOpacity 
            style={[
              styles.card,
              item.unread_count > 0 && styles.cardUnread
            ]} 
            onPress={() => openChat(item)}
            onLongPress={() => showDeleteOptions(item)}
          >
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {item.username?.charAt(0).toUpperCase() || '?'}
                </Text>
              </View>
              {item.unread_count > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {item.unread_count > 9 ? '9+' : item.unread_count}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.content}>
              <View style={styles.header}>
                <Text style={styles.username} numberOfLines={1}>
                  {item.username}
                </Text>
                <Text style={styles.date}>
                  {formatDate(lastMessage.date_envoi)}
                </Text>
              </View>

              <View style={styles.messagePreview}>
                {isMyMessage && (
                  <Ionicons 
                    name="checkmark-done" 
                    size={16} 
                    color={lastMessage.est_lu ? APP_GREEN : "#999"} 
                    style={{ marginRight: 4 }}
                  />
                )}
                <Text 
                  style={[
                    styles.lastMessage,
                    item.unread_count > 0 && styles.lastMessageUnread
                  ]} 
                  numberOfLines={1}
                >
                  {isMyMessage && 'Vous: '}
                  {lastMessage.contenu?.length > 40 
                    ? lastMessage.contenu.slice(0, 40) + "..." 
                    : lastMessage.contenu || '(Message vide)'}
                </Text>
              </View>
            </View>

            <TouchableOpacity 
              onPress={() => showDeleteOptions(item)}
              style={styles.deleteButton}
            >
              <Ionicons name="ellipsis-vertical" size={20} color="#666" />
            </TouchableOpacity>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: "#fff",
    marginBottom: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  cardUnread: {
    backgroundColor: '#F0F9FA',
    borderLeftWidth: 3,
    borderLeftColor: APP_GREEN,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: APP_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  unreadBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
    paddingHorizontal: 4,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  username: {
    fontWeight: "bold",
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
  },
  messagePreview: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lastMessage: {
    color: "#666",
    fontSize: 14,
    flex: 1,
  },
  lastMessageUnread: {
    color: '#333',
    fontWeight: '600',
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  }
});