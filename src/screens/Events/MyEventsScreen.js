// src/screens/Events/MyEventsScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { eventsAPI, registrationsAPI } from '../../api/axiosConfig';

// 🎨 Couleurs
const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

export default function MyEventsScreen({ navigation }) {
  const [tab, setTab] = useState('crees'); // 'crees' ou 'inscrits'
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadEvents = async () => {
    setLoading(true);
    try {
      let data = [];
      if (tab === 'crees') {
        // Événements que j'ai créés
        const res = await eventsAPI.getMesEvenements();
        console.log('Créés API full response:', res);
        data = res.results || res;
      } else {
        // Événements auxquels je suis inscrit
        const registrations = await registrationsAPI.getMesInscriptions();
        console.log('Inscrits API full response:', registrations);
        
        // Extrait les IDs uniques des events (évite doublons)
        const eventIds = [...new Set(
          (registrations.results || registrations || [])
            .map(reg => reg.event)  // ← Fix : reg.event est déjà l'ID (ex: 6)
            .filter(id => id)  // Supprime nulls
        )];
        
        console.log('Event IDs à fetch:', eventIds);  // Devrait être [6] maintenant !

        if (eventIds.length > 0) {
          // Fetch full events en parallèle pour compléter (date_debut, lieu, etc.)
          const fullEventsPromises = eventIds.map(async (id) => {
            try {
              const eventFull = await eventsAPI.getById(id);  // Récup full { id:6, titre:'Mariage religieux', date_debut:'2025-12-27', lieu:'...' }
              // Trouve la reg correspondante pour status/date_insc (déjà dans API)
              const matchingReg = (registrations.results || registrations || []).find(r => r.event === id);
              return {
                ...eventFull,  // Full event (avec date_debut, etc.)
                dateInscription: matchingReg?.date_inscription,
                status: matchingReg?.statut || 'pending'  // Utilise 'statut' de l'API
              };
            } catch (err) {
              console.warn(`Erreur fetch event ${id}:`, err);
              // Fallback : Utilise détails partiels de l'API si fetch foire
              const fallbackReg = (registrations.results || registrations || []).find(r => r.event === id);
              return fallbackReg ? {
                id: id,
                titre: fallbackReg.event_titre || 'Événement sans titre',
                date_debut: null,  // Pas dispo sans fetch
                dateInscription: fallbackReg.date_inscription,
                status: fallbackReg.statut || 'pending'
              } : null;
            }
          });
          
          const fullEvents = (await Promise.all(fullEventsPromises))
            .filter(e => e && e.id);  // Filtre invalides
          
          console.log('Full events from regs:', fullEvents);
          data = fullEvents;
        } else {
          console.log('Aucun ID d\'event trouvé dans les inscriptions');
          data = [];
        }
      }
      setEvents(data);
    } catch (error) {
      console.error('Erreur chargement événements :', error.response?.data || error.message || error);
      setEvents([]); // Vider la liste en cas d'erreur
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [tab]);

  const renderItem = ({ item }) => {
    console.log('Item in list:', { id: item.id, titre: item.titre, date_debut: item.date_debut, fullItem: item });  // Debug : check console pour chaque event

    // Fallback pour date invalide
    let displayDate = 'Date non disponible';
    if (item.date_debut) {
      const date = new Date(item.date_debut);
      if (!isNaN(date.getTime())) {  // Vérifie si date valide
        displayDate = date.toLocaleDateString('fr-FR');  // Format FR : 27/12/2025
      } else {
        console.warn('Date invalide pour event', item.id, ':', item.date_debut);
      }
    }

    // Si pas de titre, fallback
    const displayTitle = item.titre || 'Événement sans titre';

    // Bonus pour Inscrits : status et date d'inscription (sans "pending", traduit en "En attente")
    let extraInfo = '';
    if (tab === 'inscrits') {
      const statusText = item.status === 'pending' ? 'En attente' : (item.status || 'En attente');  // ← Fix : Traduit "pending"
      extraInfo = ` (${statusText})`;
      if (item.dateInscription) {
        const inscDate = new Date(item.dateInscription).toLocaleDateString('fr-FR');
        extraInfo += ` | Inscrit le ${inscDate}`;
      }
    }

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => {
          if (!item.id) {
            console.warn('Pas d\'ID pour cet event:', item);
            return;
          }
          console.log('Navigating to EventDetail with ID:', item.id, 'from tab:', tab);  // ← Debug extra pour clic
          // Fix : Nav vers tab "Events" > screen "EventDetail" (nested path)
          navigation.navigate('Events', { 
            screen: 'EventDetail', 
            params: { 
              eventId: item.id,
              name: displayTitle  // Optionnel : pour header/title si EventDetail l'utilise
            } 
          });
        }}
        disabled={!item.id}
      >
        <Text style={styles.title}>{displayTitle}</Text>
        <Text style={styles.date}>{displayDate}{extraInfo}</Text>
      </TouchableOpacity>
    );
  };

  const ListEmptyComponent = () => (
    <View style={{ alignItems: 'center', marginTop: 50 }}>
      <Text style={styles.emptyText}>
        {tab === 'crees' ? 'Aucun événement créé pour l\'instant.' : 'Aucun événement inscrit. Inscris-toi à un event !'}
      </Text>
      <TouchableOpacity 
        onPress={loadEvents} 
        style={{ marginTop: 15, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: APP_GREEN, borderRadius: 8 }}
        disabled={loading}
      >
        <Text style={{ color: 'white', fontWeight: 'bold' }}>Recharger</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Onglets "Créés" / "Inscrits" */}
      <View style={styles.switchContainer}>
        <TouchableOpacity
          style={[styles.switchButton, tab === 'crees' && styles.activeButton]}
          onPress={() => setTab('crees')}
          disabled={loading}
        >
          <Text style={tab === 'crees' ? styles.activeText : styles.inactiveText}>Créés</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.switchButton, tab === 'inscrits' && styles.activeButton]}
          onPress={() => setTab('inscrits')}
          disabled={loading}
        >
          <Text style={tab === 'inscrits' ? styles.activeText : styles.inactiveText}>Inscrits</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={APP_GREEN} style={{ flex: 1, justifyContent: 'center' }} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item, index) => (item.id ? item.id.toString() : index.toString())}
          renderItem={renderItem}
          ListEmptyComponent={ListEmptyComponent}
          refreshing={loading}
          onRefresh={loadEvents}  // Pull-to-refresh
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20,
    paddingTop: 60,
    backgroundColor: LIGHT_GREEN_BG,
  },
  switchContainer: { 
    flexDirection: 'row', 
    marginBottom: 20,
    gap: 10,
  },
  switchButton: { 
    flex: 1, 
    padding: 12, 
    alignItems: 'center', 
    backgroundColor: '#fff',
    borderWidth: 2, 
    borderColor: APP_GREEN,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  activeButton: { 
    backgroundColor: APP_GREEN,
    borderColor: APP_GREEN,
  },
  activeText: { 
    color: '#fff', 
    fontWeight: 'bold',
    fontSize: 15,
  },
  inactiveText: {
    color: APP_GREEN,
    fontWeight: '600',
    fontSize: 15,
  },
  card: { 
    padding: 15, 
    backgroundColor: '#fff',
    marginBottom: 10, 
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  title: { 
    fontSize: 16, 
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  date: { 
    fontSize: 14, 
    color: '#666',
  },
  emptyText: { 
    textAlign: 'center', 
    marginTop: 40, 
    color: '#999',
    fontSize: 16,
  },
});