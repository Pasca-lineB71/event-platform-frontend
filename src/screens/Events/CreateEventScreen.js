// src/screens/Events/CreateEventScreen.js
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Image,
} from "react-native";
import * as ImagePicker from 'expo-image-picker';
import DateTimePickerModal from "react-native-modal-datetime-picker";
import MapView, { Marker } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import api from "../../api/axiosConfig";
import { eventsAPI } from "../../api/axiosConfig";
import CreateTicketModal from '../../components/CreateTicketModal';

const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

const LIEUX_POPULAIRES = [
  // Burkina Faso
  { nom: "Place de la Nation, Ouagadougou", lat: 12.3686, lng: -1.5275, ville: "Ouagadougou" },
  { nom: "Stade du 4 Août, Ouagadougou", lat: 12.3478, lng: -1.5339, ville: "Ouagadougou" },
  { nom: "Place des Cinéastes, Ouagadougou", lat: 12.3714, lng: -1.5197, ville: "Ouagadougou" },
  { nom: "Parc Urbain Bangr-Weoogo, Ouagadougou", lat: 12.3892, lng: -1.5014, ville: "Ouagadougou" },
  { nom: "Palais des Sports, Ouagadougou", lat: 12.3589, lng: -1.5239, ville: "Ouagadougou" },
  { nom: "Maison du Peuple, Ouagadougou", lat: 12.3658, lng: -1.5206, ville: "Ouagadougou" },
  { nom: "Aéroport International de Ouagadougou", lat: 12.3532, lng: -1.5124, ville: "Ouagadougou" },
  { nom: "SIAO, Ouagadougou", lat: 12.3580, lng: -1.5050, ville: "Ouagadougou" },
  { nom: "Grande Mosquée de Bobo-Dioulasso", lat: 11.1771, lng: -4.2975, ville: "Bobo-Dioulasso" },
  { nom: "Cascades de Karfiguéla, Banfora", lat: 10.5972, lng: -4.7644, ville: "Banfora" },
  // International
  { nom: "Tour Eiffel, Paris", lat: 48.8584, lng: 2.2945, ville: "Paris, France" },
  { nom: "Stade de France, Saint-Denis", lat: 48.9245, lng: 2.3601, ville: "Paris, France" },
  { nom: "Times Square, New York", lat: 40.7580, lng: -73.9855, ville: "New York, USA" },
  { nom: "Hollywood Sign, Los Angeles", lat: 34.1341, lng: -118.3215, ville: "Los Angeles, USA" },
  { nom: "Place de l'Indépendance, Dakar", lat: 14.6928, lng: -17.4467, ville: "Dakar, Sénégal" },
  { nom: "Basilique Notre-Dame de la Paix, Yamoussoukro", lat: 6.8119, lng: -5.2888, ville: "Yamoussoukro, Côte d'Ivoire" },
];

export default function CreateEventScreen({ navigation, route}) {
  const { event: eventToEdit, edit: isEditMode } = route.params || {};
 
  const [titre, setTitre] = useState(eventToEdit?.titre || "");
  const [date, setDate] = useState(eventToEdit?.date_debut ? new Date(eventToEdit.date_debut) : null);
  const [dateFin, setDateFin] = useState(eventToEdit?.date_fin ? new Date(eventToEdit.date_fin) : null);
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDateFinPicker, setShowDateFinPicker] = useState(false);
  const [participants, setParticipants] = useState(eventToEdit?.capacite_max?.toString() || "");
  const [lieuRecherche, setLieuRecherche] = useState(eventToEdit?.lieu || "");
  const [lieuSelectionne, setLieuSelectionne] = useState(eventToEdit?.lieu || "");
  const [description, setDescription] = useState(eventToEdit?.description || "");
  const [imageCouverture, setImageCouverture] = useState(eventToEdit?.image_couverture || null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionsAPI, setSuggestionsAPI] = useState([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [showTicketPrompt, setShowTicketPrompt] = useState(false);
  const [billets, setBillets] = useState([]);

  const [region, setRegion] = useState({
     latitude: parseFloat(eventToEdit?.latitude) || 12.3714,
     longitude: parseFloat(eventToEdit?.longitude) || -1.5197,
     latitudeDelta: 0.02,
     longitudeDelta: 0.02,
  });
  const mapRef = useRef(null);
  // ✅ Déterminer si l'événement est multi-jours au chargement
  useEffect(() => {
    if (eventToEdit?.date_debut && eventToEdit?.date_fin) {
      const debut = new Date(eventToEdit.date_debut);
      const fin = new Date(eventToEdit.date_fin);
      const diffHeures = (fin - debut) / (1000 * 60 * 60);
      // Si la différence n'est pas exactement 24h, c'est multi-jours
      setIsMultiDay(diffHeures !== 24 || debut.getHours() !== fin.getHours());
    }
  }, [eventToEdit]);

  const lieuxFiltres = LIEUX_POPULAIRES.filter(lieu =>
    lieu.nom.toLowerCase().includes(lieuRecherche.toLowerCase())
  );

  const fetchSuggestionsAPI = async (query) => {
    if (query.length < 3 || lieuxFiltres.length > 0) return;
    setIsLoadingSuggestions(true);
    try {
      const response = await axios.get("https://nominatim.openstreetmap.org/search", {
        params: {
          format: "json",
          q: query,
          limit: 5,
          addressdetails: 1,
        },
      });
      const apiResults = response.data.map(item => ({
        nom: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        ville: item.address?.city || item.address?.town || item.address?.country || "Inconnu",
      }));
      setSuggestionsAPI(apiResults);
    } catch (error) {
      console.log("Erreur API:", error);
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  const selectionnerLieu = (lieu) => {
    setLieuRecherche(lieu.nom);
    setLieuSelectionne(lieu.nom);
    setShowSuggestions(false);
    setSuggestionsAPI([]);

    const newRegion = {
      latitude: lieu.lat,
      longitude: lieu.lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    setRegion(newRegion);

    if (mapRef.current) {
      mapRef.current.animateToRegion(newRegion, 1000);
    }
  };

  const handleLieuChange = (text) => {
    setLieuRecherche(text);
    setShowSuggestions(text.length > 0);
    if (lieuSelectionne && text !== lieuSelectionne) {
      setLieuSelectionne("");
    }
    if (text.length >= 3 && lieuxFiltres.length === 0) {
      fetchSuggestionsAPI(text);
    } else {
      setSuggestionsAPI([]);
    }
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission refusée", "Accès à la galerie requis.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageCouverture(result.assets[0].uri);
    }
  };

  const handleCreateEvent = async () => {
    const finalLieu = lieuSelectionne || lieuRecherche.trim();
    if (!titre || !finalLieu || !participants || !date) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs obligatoires.");
      return;
    }

    let payload = {
      titre: titre.trim(),
      date_debut: date.toISOString(),
      date_fin: isMultiDay ? dateFin?.toISOString() : new Date(date.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      lieu: finalLieu.trim(),
      description: description.trim() || "",
      capacite_max: parseInt(participants, 10),
      latitude: region.latitude,
      longitude: region.longitude,
      billets: billets,
    };

    let formData = null;
    if (imageCouverture && !imageCouverture.startsWith('http')) {
    formData = new FormData();
    Object.keys(payload).forEach(key => {
      if (key === 'billets') {
        formData.append(key, JSON.stringify(payload[key]));
      } else {
        formData.append(key, payload[key].toString());
      }
    });
       formData.append('image_couverture', {
      uri: imageCouverture,
      type: 'image/jpeg',
      name: 'couverture.jpg',
    });
    payload = formData;
  }

    try {
    if (isEditMode && eventToEdit) {
      // ✅ Mode édition : PUT
      await (formData 
        ? api.put(`/events/${eventToEdit.id}/`, payload, { headers: { 'Content-Type': 'multipart/form-data' } })
        : eventsAPI.update(eventToEdit.id, payload)
      );
      Alert.alert("Succès", "Événement mis à jour !", [{ 
        text: "OK", 
        onPress: () => {
          console.log("🚀 Navigation vers EventDetail avec ID:", eventToEdit.id);
          navigation.navigate('EventDetail', { 
           eventId: eventToEdit.id,
           refresh: Date.now()
         });
        }
    }]);
    } else {
      // ✅ Mode création : POST
      await (formData 
        ? api.post('/events/', payload, { headers: { 'Content-Type': 'multipart/form-data' } })
        : eventsAPI.create(payload)
      );
      Alert.alert("Succès", "Événement créé !", [{ text: "OK", onPress: () => navigation.goBack() }]);
    }
  } catch (error) {
    Alert.alert("Erreur", `Impossible de ${isEditMode ? 'modifier' : 'créer'} l'événement : ${error.response?.data?.message || 'Erreur inconnue'}`);
  }
};
  const handleMapPress = async (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setRegion({ ...region, latitude, longitude });

    try {
      const response = await axios.get("https://nominatim.openstreetmap.org/reverse", {
        params: { format: "json", lat: latitude, lon: longitude, addressdetails: 1, zoom: 18 },
      });
      const address = response.data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      setLieuRecherche(address);
      setLieuSelectionne(address);
    } catch (error) {
      const fallback = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      setLieuRecherche(fallback);
      setLieuSelectionne(fallback);
    }
  };

  // ✅ Fermer le modal correctement
  const handleCloseTicketModal = () => {
    setShowTicketModal(false);
  };

  // ✅ Sauvegarder les billets ET fermer le modal
  const handleSaveTickets = (tickets) => {
    setBillets(tickets);
    setShowTicketModal(false);
  };

  const allSuggestions = [...lieuxFiltres, ...suggestionsAPI];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>

        <Text style={styles.screenTitle}>
          {isEditMode ? "Modifier l'événement" : "Créer un événement"}
        </Text>
        
        <TextInput 
          style={styles.input} 
          placeholder="Titre de l'événement" 
          placeholderTextColor="#999" 
          value={titre} 
          onChangeText={setTitre} 
        />
        
        <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={[styles.inputText, { color: date ? '#333' : '#999' }]}>
            {date ? `${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : "Date"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsMultiDay(!isMultiDay)} style={styles.input}>
          <View style={styles.switchContent}>
            <Text style={styles.switchLabel}>Événement multi-jours ?</Text>
            <View style={styles.switchBadge}>
              <Ionicons name={isMultiDay ? "checkmark-circle" : "close-circle"} size={24} color={isMultiDay ? APP_GREEN : '#999'} />
              <Text style={[styles.switchText, { color: isMultiDay ? APP_GREEN : '#999' }]}>{isMultiDay ? 'Oui' : 'Non'}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {isMultiDay && (
          <TouchableOpacity style={styles.input} onPress={() => setShowDateFinPicker(true)}>
            <Text style={[styles.inputText, { color: dateFin ? '#333' : '#999' }]}>
              {dateFin ? `${dateFin.toLocaleDateString('fr-FR')} à ${dateFin.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : "Date de fin"}
            </Text>
          </TouchableOpacity>
        )}

        <DateTimePickerModal 
          isVisible={showDatePicker} 
          mode="datetime" 
          onConfirm={(d) => { setDate(d); setShowDatePicker(false); }} 
          onCancel={() => setShowDatePicker(false)} 
          date={date || new Date()} 
          minimumDate={new Date()} 
        />
        
        {isMultiDay && (
          <DateTimePickerModal 
            isVisible={showDateFinPicker} 
            mode="datetime" 
            onConfirm={(d) => { setDateFin(d); setShowDateFinPicker(false); }} 
            onCancel={() => setShowDateFinPicker(false)} 
            date={dateFin || new Date(date?.getTime() + 86400000)} 
            minimumDate={date || new Date()} 
          />
        )}

        <TextInput 
          style={styles.input} 
          placeholder="Places disponibles" 
          placeholderTextColor="#999" 
          keyboardType="numeric" 
          value={participants} 
          onChangeText={setParticipants}
          onBlur={() => {
            if (participants && billets.length === 0) {
              setShowTicketPrompt(true);
            }
          }}
        />

        {/* ✅ Prompt pour créer des billets */}
        {showTicketPrompt && (
          <View style={styles.ticketPrompt}>
            <Ionicons name="ticket" size={32} color={APP_GREEN} style={{ alignSelf: 'center', marginBottom: 10 }} />
            <Text style={styles.ticketPromptText}>Voulez-vous créer des billets pour cet événement ?</Text>
            <Text style={styles.ticketPromptSubtext}>Sans billets, personne ne pourra s'inscrire</Text>
            <View style={styles.ticketPromptButtons}>
              <TouchableOpacity 
                style={styles.ticketPromptNo}
                onPress={() => setShowTicketPrompt(false)}
              >
                <Text style={styles.ticketPromptNoText}>Non, plus tard</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.ticketPromptYes}
                onPress={() => {
                  setShowTicketPrompt(false);
                  setShowTicketModal(true);
                }}
              >
                <Text style={styles.ticketPromptYesText}>Oui, créer maintenant</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ✅ Affichage des billets créés */}
        {billets.length > 0 && (
          <View style={styles.billetsRecap}>
            <View style={styles.billetsRecapHeader}>
              <Text style={styles.billetsRecapTitle}>✅ {billets.length} type(s) de billet créé(s)</Text>
              <TouchableOpacity onPress={() => setShowTicketModal(true)}>
                <Text style={styles.billetsRecapEdit}>Modifier</Text>
              </TouchableOpacity>
            </View>
            {billets.map((b, i) => (
              <Text key={i} style={styles.billetItem}>
                • {b.nom_type} - {b.prix === 0 ? 'Gratuit' : `${b.prix} FCFA`} ({b.quantite_disponible} places)
              </Text>
            ))}
          </View>
        )}

        <Text style={styles.sectionLabel}>Sélectionnez le lieu</Text>
        
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput 
            style={styles.searchInput} 
            placeholder="Rechercher un lieu dans le monde" 
            placeholderTextColor="#999" 
            value={lieuRecherche} 
            onChangeText={handleLieuChange} 
            onFocus={() => setShowSuggestions(lieuRecherche.length > 0)} 
          />
          {lieuRecherche.length > 0 && (
            <TouchableOpacity onPress={() => { 
              setLieuRecherche(""); 
              setLieuSelectionne(""); 
              setShowSuggestions(false); 
              setSuggestionsAPI([]); 
            }}>
              <Ionicons name="close-circle" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>

        {showSuggestions && allSuggestions.length > 0 && (
          <View style={styles.suggestionsContainer}>
            {isLoadingSuggestions ? (
              <Text style={styles.loadingText}>Chargement...</Text>
            ) : (
              <FlatList 
                data={allSuggestions.slice(0, 5)} 
                keyExtractor={(_, i) => i.toString()} 
                scrollEnabled={false} 
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.suggestionItem} onPress={() => selectionnerLieu(item)}>
                    <Ionicons name="location" size={18} color={APP_GREEN} />
                    <View style={styles.suggestionTextContainer}>
                      <Text style={styles.suggestionText}>{item.nom}</Text>
                      <Text style={styles.suggestionVille}>{item.ville}</Text>
                    </View>
                  </TouchableOpacity>
                )} 
              />
            )}
          </View>
        )}

        {showSuggestions && allSuggestions.length === 0 && !isLoadingSuggestions && lieuRecherche.length > 0 && (
          <View style={styles.noResultsContainer}>
            <Ionicons name="information-circle" size={20} color={APP_GREEN} />
            <Text style={styles.noResultsInfo}>
              Aucune suggestion trouvée. Vous pouvez quand même utiliser "{lieuRecherche}" et le positionner sur la carte mondiale.
            </Text>
          </View>
        )}

        <View style={styles.mapContainer}>
          <MapView 
            ref={mapRef} 
            style={styles.map} 
            region={region} 
            onPress={handleMapPress} 
            showsUserLocation 
            showsMyLocationButton
          >
            <Marker 
              coordinate={{ latitude: region.latitude, longitude: region.longitude }} 
              draggable 
              onDragEnd={(e) => setRegion({ ...region, ...e.nativeEvent.coordinate })} 
              pinColor={APP_GREEN} 
              title={lieuRecherche || "Position"} 
            />
          </MapView>
        </View>

        <Text style={styles.mapHint}>
          💡 Astuce : Pincez pour zoomer, cliquez sur la carte pour positionner votre événement
        </Text>

        <Text style={styles.sectionLabel}>Image de couverture (optionnel)</Text>
        <TouchableOpacity onPress={pickImage} style={styles.imageButton}>
          <View style={styles.imageContent}>
            <Ionicons name="image-outline" size={24} color={APP_GREEN} />
            <Text style={styles.imageText}>{imageCouverture ? "Modifier l'image" : "Ajouter une image"}</Text>
          </View>
          {imageCouverture && (
            <Image source={{ uri: imageCouverture }} style={styles.imagePreview} resizeMode="cover" />
          )}
        </TouchableOpacity>

        <TextInput 
          style={[styles.input, styles.textArea]} 
          placeholder="Description" 
          placeholderTextColor="#999" 
          multiline 
          numberOfLines={4} 
          textAlignVertical="top" 
          value={description} 
          onChangeText={setDescription} 
        />

        <View style={styles.buttons}>
          <TouchableOpacity style={[styles.button, styles.cancelButton]} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.saveButton]} onPress={handleCreateEvent}>
            <Text style={styles.saveButtonText}>
              {isEditMode ? "Mettre à jour" : "Enregistrer"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ✅ Modal avec les bonnes props */}
      <CreateTicketModal
        visible={showTicketModal}              // contrôle d’ouverture
        eventId={null} 
        onClose={() => setShowTicketModal(false)}
        onSave={(tickets) => {
          setBillets(tickets)
          setShowTicketModal(false)
      }}               
             
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: LIGHT_GREEN_BG, padding: 15 },
   screenTitle: { fontSize: 24, fontWeight: 'bold', color: APP_GREEN, marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E0E0E0', padding: 16, fontSize: 16, marginBottom: 1, color: '#333' },
  inputText: { fontSize: 16, color: '#333' },
  switchContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 16, color: '#999' },
  switchBadge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  switchText: { fontSize: 16, fontWeight: '600' },
  textArea: { minHeight: 100, marginTop: 15, borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8 },
  sectionLabel: { fontSize: 16, color: '#333', marginTop: 20, marginBottom: 10, fontWeight: '500' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, marginBottom: 5, borderWidth: 1, borderColor: '#E0E0E0' },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 16, color: '#333', padding: 0 },
  suggestionsContainer: { backgroundColor: '#fff', borderRadius: 8, marginBottom: 10, elevation: 3, maxHeight: 200 },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  suggestionTextContainer: { marginLeft: 10, flex: 1 },
  suggestionText: { fontSize: 15, color: '#333', fontWeight: '500' },
  suggestionVille: { fontSize: 13, color: '#666', marginTop: 2 },
  loadingText: { padding: 20, textAlign: 'center', color: '#666', fontStyle: 'italic' },
  noResultsContainer: { backgroundColor: '#E8F5F5', borderRadius: 8, padding: 15, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  noResultsInfo: { flex: 1, fontSize: 14, color: '#333', lineHeight: 20 },
  mapContainer: { height: 250, borderRadius: 8, overflow: 'hidden', marginBottom: 15, borderWidth: 2, borderColor: APP_GREEN },
  map: { flex: 1 },
  mapHint: { fontSize: 13, color: '#666', fontStyle: 'italic', marginBottom: 15, textAlign: 'center' },
  ticketPrompt: { backgroundColor: LIGHT_GREEN_BG, padding: 20, borderRadius: 12, marginTop: 15, marginBottom: 15, borderWidth: 2, borderColor: APP_GREEN },
  ticketPromptText: { fontSize: 16, color: '#333', marginBottom: 5, textAlign: 'center', fontWeight: '600' },
  ticketPromptSubtext: { fontSize: 13, color: '#666', marginBottom: 15, textAlign: 'center', fontStyle: 'italic' },
  ticketPromptButtons: { flexDirection: 'row', gap: 10 },
  ticketPromptNo: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ccc', alignItems: 'center' },
  ticketPromptNoText: { color: '#666', fontWeight: '600' },
  ticketPromptYes: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: APP_GREEN, alignItems: 'center' },
  ticketPromptYesText: { color: '#fff', fontWeight: 'bold' },
  billetsRecap: { backgroundColor: '#E8F5E8', padding: 15, borderRadius: 12, marginTop: 15, borderWidth: 1, borderColor: '#4CAF50' },
  billetsRecapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  billetsRecapTitle: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
  billetsRecapEdit: { fontSize: 14, color: APP_GREEN, fontWeight: '600', textDecorationLine: 'underline' },
  billetItem: { fontSize: 14, color: '#333', marginTop: 5, lineHeight: 20 },
  imageButton: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, padding: 16, marginBottom: 15 },
  imageContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  imageText: { fontSize: 16, color: '#999' },
  imagePreview: { width: '100%', height: 150, borderRadius: 8, marginTop: 12 },
  buttons: { flexDirection: "row", justifyContent: "space-between", marginTop: 20, gap: 10 },
  button: { flex: 1, paddingVertical: 16, borderRadius: 25, alignItems: "center" },
  cancelButton: { backgroundColor: "#fff", borderWidth: 1, borderColor: '#ccc' },
  cancelButtonText: { color: "#333", fontSize: 16, fontWeight: '600' },
  saveButton: { backgroundColor: APP_GREEN },
  saveButtonText: { color: "white", fontSize: 16, fontWeight: '600' },
});