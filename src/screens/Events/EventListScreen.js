// src/screens/Events/EventListScreen.js
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Image,
} from "react-native";
import { eventsAPI } from "../../api/axiosConfig";
import { Ionicons as Icon } from "@expo/vector-icons";
import ScreenWrapper from "../../components/ScreenWrapper"; // ✅ IMPORTANT : Importer ScreenWrapper

const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

export default function EventListScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadEvents = async () => {
    try {
      const data = await eventsAPI.getAll();
      console.log('📋 Events loaded:', data);
      
      let eventsList = data.results || data;
      const maintenant = new Date();
      
      const evenementsFuturs = [];
      const evenementsPasses = [];
      
      eventsList.forEach(event => {
        const dateEvent = new Date(event.date_debut.replace(' ', 'T'));
        if (dateEvent >= maintenant) {
          evenementsFuturs.push(event);
        } else {
          evenementsPasses.push(event);
        }
      });
      
      evenementsFuturs.sort((a, b) => {
        const dateA = new Date(a.date_debut.replace(' ', 'T'));
        const dateB = new Date(b.date_debut.replace(' ', 'T'));
        return dateA - dateB;
      });
      
      evenementsPasses.sort((a, b) => {
        const dateA = new Date(a.date_debut.replace(' ', 'T'));
        const dateB = new Date(b.date_debut.replace(' ', 'T'));
        return dateB - dateA;
      });
      
      setEvents([...evenementsFuturs, ...evenementsPasses]);
    } catch (error) {
      console.error("Erreur lors du chargement des événements:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadEvents();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return 'Date non définie';
    const date = new Date(dateString.replace(' ', 'T'));
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const renderEventCard = ({ item, index }) => {
    const maintenant = new Date();
    const dateEvent = new Date(item.date_debut.replace(' ', 'T'));
    const estPasse = dateEvent < maintenant;

    return (
      <TouchableOpacity
        style={[styles.card, estPasse && styles.cardPasse]}
        onPress={() => navigation.navigate("EventDetail", { eventId: item.id })}
      >
        <View style={styles.imageContainer}>
          {item.image_couverture ? (
            <Image
              source={{ uri: item.image_couverture }}
              style={[styles.eventImage, estPasse && styles.imagePasse]}
              onError={(error) => console.log('Image load error:', error.nativeEvent.error)}
            />
          ) : (
            <View style={[styles.eventImage, styles.placeholderImage, estPasse && styles.placeholderPasse]}>
              <Icon name="calendar" size={24} color="#fff" />
            </View>
          )}

          <View style={[styles.badge, estPasse && styles.badgePasse]}>
            <Text style={styles.badgeText}>{index + 1}</Text>
          </View>

          {estPasse && (
            <View style={styles.passeLabel}>
              <Text style={styles.passeLabelText}>PASSÉ</Text>
            </View>
          )}
        </View>

        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, estPasse && styles.textPasse]} numberOfLines={2}>
            {item.titre}
          </Text>

          <View style={styles.row}>
            <Icon name="calendar-outline" size={16} color={estPasse ? "#999" : APP_GREEN} />
            <Text style={[styles.cardDate, estPasse && styles.textPasse]}>
              {formatDate(item.date_debut)}
            </Text>
          </View>

          <View style={styles.row}>
            <Icon name="location-outline" size={16} color={estPasse ? "#999" : "#555"} />
            <Text style={[styles.cardLocation, estPasse && styles.textPasse]} numberOfLines={1}>
              {item.lieu}
            </Text>
          </View>

          {item.category_nom && (
            <View style={[styles.categoryTag, estPasse && styles.categoryTagPasse]}>
              <Text style={[styles.categoryText, estPasse && styles.categoryTextPasse]}>
                {item.category_nom}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // ✅ Afficher le loading avec ScreenWrapper
  if (loading) {
    return (
      <ScreenWrapper title="Évènements">
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={APP_GREEN} />
        </View>
      </ScreenWrapper>
    );
  }

  // ✅ Wrapper principal avec titre
  return (
    <ScreenWrapper title="Évènements">
      <View style={styles.container}>
        <FlatList
          data={events}
          renderItem={renderEventCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="calendar-outline" size={60} color="#ccc" />
              <Text style={styles.emptyText}>Aucun évènement disponible</Text>
            </View>
          }
        />

        {/* FAB */}
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate("CreateEvent")}
        >
          <Icon name="add" size={35} color="white" />
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_GREEN_BG,
  },
  list: {
    padding: 15,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardPasse: {
    backgroundColor: "#f5f5f5",
    opacity: 0.7,
  },
  imageContainer: {
    position: "relative",
    marginRight: 15,
  },
  eventImage: {
    width: 55,
    height: 55,
    borderRadius: 10,
    backgroundColor: "#ddd",
  },
  imagePasse: {
    opacity: 0.5,
  },
  placeholderImage: {
    backgroundColor: APP_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderPasse: {
    backgroundColor: "#999",
  },
  badge: {
    position: "absolute",
    bottom: -3,
    right: -3,
    backgroundColor: APP_GREEN,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  badgePasse: {
    backgroundColor: "#999",
  },
  badgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  passeLabel: {
    position: "absolute",
    top: -5,
    left: -5,
    backgroundColor: "#ff5252",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  passeLabelText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "bold",
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 6,
  },
  textPasse: {
    color: "#999",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  cardDate: {
    marginLeft: 6,
    color: APP_GREEN,
    fontWeight: "600",
    fontSize: 14,
  },
  cardLocation: {
    marginLeft: 6,
    color: "#555",
    fontSize: 14,
  },
  categoryTag: {
    backgroundColor: LIGHT_GREEN_BG,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  categoryTagPasse: {
    backgroundColor: "#e8e8e8",
  },
  categoryText: {
    color: APP_GREEN,
    fontSize: 11,
    fontWeight: '600',
  },
  categoryTextPasse: {
    color: "#999",
  },
  emptyContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: "#777",
    marginTop: 10,
  },
  fab: {
    position: "absolute",
    bottom: 120, // ✅ Ajusté pour ne pas chevaucher la barre d'onglets
    right: 25,
    backgroundColor: APP_GREEN,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: LIGHT_GREEN_BG,
  },
});