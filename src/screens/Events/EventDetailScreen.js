// src/screens/Events/EventDetailScreen.js - VERSION AVEC STATISTIQUES DU BACKEND
import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Image,
  TouchableOpacity,
  Alert,
  FlatList,
} from 'react-native';
import { eventsAPI, ticketsAPI, registrationsAPI } from '../../api/axiosConfig';
import { AuthContext } from '../../context/AuthContext';
import CommentsSection from '../../components/CommentsSection';
import { Ionicons } from "@expo/vector-icons";
import CreateTicketModal from '../../components/CreateTicketModal';

const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

export default function EventDetailScreen({ route, navigation }) {
  const { eventId } = route.params;
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketStatistics, setTicketStatistics] = useState(null); // 🆕 Statistiques du backend
  const [loading, setLoading] = useState(true);
  const { user } = useContext(AuthContext);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  
  const [userRegistration, setUserRegistration] = useState(null);
  const [checkingRegistration, setCheckingRegistration] = useState(true);
  
  const [modalMode, setModalMode] = useState('create'); // 'create' ou 'restock'
  const [ticketToRestock, setTicketToRestock] = useState(null);

  useEffect(() => {
    loadEventDetails();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      console.log("🔄 Rechargement au focus de l'écran");
      loadEventDetails();
    });

    return unsubscribe;
  }, [navigation]);
  const loadEventDetails = async () => {
  try {
    setLoading(true);

    console.log('🔍 === DÉBUT DU CHARGEMENT ===');
    console.log('Event ID:', eventId);
    
    // 🎯 Récupérer l'événement avec ses statistiques
    const eventData = await eventsAPI.getById(eventId);
    
    // 🔍 LOGS DE DÉBOGAGE DÉTAILLÉS
    console.log('📦 === DONNÉES COMPLÈTES DU BACKEND ===');
    console.log(JSON.stringify(eventData, null, 2));
    
    console.log('\n📊 === VÉRIFICATION TICKET_STATISTICS ===');
    console.log('ticket_statistics existe?', !!eventData.ticket_statistics);
    console.log('ticket_statistics:', eventData.ticket_statistics);
    
    if (eventData.ticket_statistics) {
      console.log('\n✅ === STATISTIQUES TROUVÉES ===');
      console.log('total_crees:', eventData.ticket_statistics.total_crees);
      console.log('total_vendus:', eventData.ticket_statistics.total_vendus);
      console.log('total_disponibles:', eventData.ticket_statistics.total_disponibles);
      console.log('Nombre de types de billets:', eventData.ticket_statistics.details_par_type?.length);
      
      // Log de chaque billet
      eventData.ticket_statistics.details_par_type?.forEach((ticket, index) => {
        console.log(`\n🎫 Billet ${index + 1}:`);
        console.log('  - ID:', ticket.id);
        console.log('  - Nom:', ticket.nom_type);
        console.log('  - Vendus:', ticket.vendus);
        console.log('  - Disponibles:', ticket.disponibles);
        console.log('  - Total:', ticket.total);
        console.log('  - Épuisé:', ticket.est_epuise);
        console.log('  - Gratuit:', ticket.est_gratuit);
        console.log('  - Pourcentage vendus:', ticket.pourcentage_vendus);
      });
    } else {
      console.log('\n⚠️ === PAS DE STATISTIQUES ===');
      console.log('Chargement manuel des billets...');
    }
    
    setEvent(eventData);
    
    // 🎯 Les statistiques sont déjà dans eventData.ticket_statistics
    if (eventData.ticket_statistics) {
      setTicketStatistics(eventData.ticket_statistics);
      setTickets(eventData.ticket_statistics.details_par_type || []);
      
      console.log('\n💾 === ÉTAT MIS À JOUR ===');
      console.log('ticketStatistics stocké:', eventData.ticket_statistics);
      console.log('tickets stockés:', eventData.ticket_statistics.details_par_type?.length, 'billets');
    } else {
      const ticketsData = await ticketsAPI.getByEvent(eventId);
      const ticketsList = ticketsData.results || ticketsData;
      setTickets(ticketsList);
      console.log('\n💾 Tickets chargés manuellement:', ticketsList.length, 'billets');
    }

    await checkUserRegistration();
    
    console.log('🏁 === FIN DU CHARGEMENT ===\n');

  } catch (error) {
    console.error('❌ === ERREUR ===');
    console.error('Message:', error.message);
    console.error('Response:', error.response?.data);
    console.error('Status:', error.response?.status);
    Alert.alert('Erreur', 'Impossible de charger les détails de l\'événement');
  } finally {
    setLoading(false);
    setCheckingRegistration(false);
  }
};
 

  const checkUserRegistration = async () => {
    try {
      setCheckingRegistration(true);
      const response = await registrationsAPI.getMy();
      const registrations = response.results || response;
      
      const existingReg = registrations.find(
        reg => Number(reg.event) === Number(eventId) && ['pending', 'confirmed'].includes(reg.statut)
      );
      
      setUserRegistration(existingReg);
      
      if (existingReg) {
        console.log('✅ Inscription existante trouvée:', existingReg);
      }
    } catch (error) {
      console.error('Erreur vérification inscription:', error);
      setUserRegistration(null);
    } finally {
      setCheckingRegistration(false);
    }
  };

  const handleRegister = async () => {
    if (userRegistration) {
      Alert.alert(
        'Déjà inscrit',
        `Vous avez déjà une inscription ${userRegistration.statut === 'confirmed' ? 'confirmée' : 'en attente'} pour cet événement.`,
        [
          {
            text: 'Voir mes inscriptions',
            onPress: () => navigation.navigate('MyRegistrations')
          },
          { text: 'OK' }
        ]
      );
      return;
    }

    if (!selectedTicket) {
      Alert.alert("Choix requis", "Veuillez choisir un billet d'abord.");
      return;
    }

    try {
      // Recharger les statistiques pour vérifier la disponibilité
      const freshEventData = await eventsAPI.getById(eventId);
      const freshTicket = freshEventData.ticket_statistics?.details_par_type?.find(
        t => t.id === selectedTicket.id
      );

      if (!freshTicket || freshTicket.disponibles === 0) {
        Alert.alert(
          "Billet épuisé",
          "Ce type de billet n'est plus disponible.",
          [
            { text: "Retour", onPress: () => loadEventDetails() },
            { 
              text: "Contacter l'organisateur",
              onPress: () => navigation.navigate("Chat", {
                receiver: { id: event.organisateur },
                messageAuto: `Bonjour 👋,
Je suis intéressé(e) par ton événement **${event.titre}**, mais le billet *${selectedTicket.nom_type}* est épuisé.

Serait-il possible d'augmenter le stock ou de créer de nouveaux billets pour que je puisse m'inscrire ?

Merci ! 🎟️`
              })
            }
          ]
        );
        return;
      }

      navigation.navigate("RegisterEvent", {
        event,
        ticket: freshTicket
      });
    } catch (error) {
      console.error("Erreur vérification billet:", error);
      Alert.alert("Erreur", "Impossible de vérifier la disponibilité du billet");
    }
  };

  const handleEditEvent = () => {
    if (user && event && user.id !== event.organisateur) {
      Alert.alert("Accès refusé", "Seul l'organisateur peut modifier cet événement.");
      return;
    }
    navigation.navigate('CreateEvent', { event, edit: true });
  };

  const handleCreateTicket = () => {
  if (user && event && user.id !== event.organisateur) {
    Alert.alert("Accès refusé", "Seul l'organisateur peut créer des billets.");
    return;
  }
  setModalMode('create');
  setTicketToRestock(null);
  setShowTicketModal(true);
};

const handleRestockTicket = (ticket) => {
  if (user && event && user.id !== event.organisateur) {
    Alert.alert("Accès refusé", "Seul l'organisateur peut ajouter des places.");
    return;
  }
  setModalMode('restock');
  setTicketToRestock(ticket);
  setShowTicketModal(true);
};

// MODIFIEZ la fonction handleSaveTickets pour gérer les deux modes :

const handleSaveTickets = async (ticketsData, mode) => {
  try {
    if (mode === 'restock') {
      // Mode réapprovisionnement : mettre à jour le billet existant
      const ticketData = ticketsData[0];
      const ticketId = ticketData.id;
      
      // ✅ Trouver le billet actuel dans les tickets déjà chargés
      const currentTicket = tickets.find(t => t.id === ticketId);
      if (!currentTicket) {
        Alert.alert("Erreur", "Impossible de trouver le billet.");
        return;
      }
      
      // ✅ Calculer la nouvelle quantité (quantité actuelle + quantité ajoutée)
      const newQuantity = currentTicket.disponibles + ticketData.quantite_disponible;
      
      // Mettre à jour le billet avec la nouvelle quantité
      await ticketsAPI.update(ticketId, {
        quantite_disponible: newQuantity
      });
      
      Alert.alert(
        "Succès", 
        `${ticketData.quantite_disponible} places ajoutées avec succès ! 🎟️\n\nTotal disponible : ${newQuantity}`
      );
    } else {
      // Mode création : créer de nouveaux billets
      const promises = ticketsData.map(ticket => 
        ticketsAPI.create({
          event: eventId,
          ...ticket
        })
      );
      
      await Promise.all(promises);
      Alert.alert("Succès", "Nouveaux billets créés !");
    }
    
    setShowTicketModal(false);
    loadEventDetails();
  } catch (error) {
    console.error("Erreur lors de l'enregistrement des billets:", error);
    Alert.alert("Erreur", "Impossible d'enregistrer les billets.");
  }
};

  if (loading || checkingRegistration) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={APP_GREEN} />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Événement introuvable</Text>
      </View>
    );
  }

  // 🎯 Utiliser les données des statistiques du backend
  const hasAvailableTickets = tickets.length > 0 && tickets.some(t => 
    !t.est_epuise && t.disponibles > 0
  );

  const hasTicketsButSoldOut = tickets.length > 0 && !hasAvailableTickets;
  const noTicketsAtAll = tickets.length === 0;
  const participantsCount =
  event?.participants_count ??
  ticketStatistics?.total_vendus ??
  0;
  const isOrganisateur = user && event && user.id === event.organisateur;

  return (
    <>
      <FlatList
        data={[1]}
        keyExtractor={() => "event-detail"}
        renderItem={() => (
          <View style={styles.card}>
            {event.image_couverture && (
              <Image
                source={{ uri: `${event.image_couverture}?t=${route.params?.refresh || Date.now()}` }}
                style={styles.coverImage}
                key={route.params?.refresh || event.image_couverture}
              />
            )}

            {event.category_nom && (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{event.category_nom}</Text>
              </View>
            )}

            <Text style={styles.title}>{event.titre}</Text>
            
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Ionicons name="calendar" size={20} color={APP_GREEN} />
                <Text style={styles.infoValue}>{formatDateRange(event.date_debut, event.date_fin)}</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="location" size={20} color={APP_GREEN} />
                <Text style={styles.infoValue}>{event.lieu}</Text>
              </View>
            </View>

            <View style={styles.descriptionContainer}>
              <Text style={styles.descriptionTitle}>Description</Text>
              <Text style={styles.description}>{event.description}</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{participantsCount}</Text>
                <Text style={styles.statLabel}>Participants</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{event.places_disponibles}</Text>
                <Text style={styles.statLabel}>Places restantes</Text>
              </View>
            </View>

            {/* ✅ Vue organisateur avec statistiques du backend */}
            {isOrganisateur && tickets.length > 0 && ticketStatistics && (
              <View style={styles.organizerSection}>
                <View style={styles.organizerHeader}>
                  <Ionicons name="bar-chart" size={24} color={APP_GREEN} />
                  <Text style={styles.organizerTitle}>Gestion des billets</Text>
                </View>

                {/* Statistiques globales depuis le backend */}
                <View style={styles.ticketStatsCard}>
                  <View style={styles.ticketStatItem}>
                    <Text style={styles.ticketStatNumber}>{ticketStatistics.total_crees}</Text>
                    <Text style={styles.ticketStatLabel}>Total créés</Text>
                  </View>
                  <View style={styles.ticketStatDivider} />
                  <View style={styles.ticketStatItem}>
                    <Text style={[styles.ticketStatNumber, { color: '#4CAF50' }]}>
                      {ticketStatistics.total_vendus}
                    </Text>
                    <Text style={styles.ticketStatLabel}>Vendus</Text>
                  </View>
                  <View style={styles.ticketStatDivider} />
                  <View style={styles.ticketStatItem}>
                    <Text style={[styles.ticketStatNumber, { color: '#FF9800' }]}>
                      {ticketStatistics.total_disponibles}
                    </Text>
                    <Text style={styles.ticketStatLabel}>Disponibles</Text>
                  </View>
                </View>

                {/* Liste détaillée des billets */}
                <Text style={styles.ticketsListTitle}>Détails par type de billet :</Text>
                {tickets.map((ticket, index) => (
                  <View 
                    key={ticket.id || index} 
                    style={[
                      styles.organizerTicketCard,
                      ticket.est_epuise && styles.organizerTicketCardEpuise
                    ]}
                  >
                    <View style={styles.organizerTicketHeader}>
                      <View style={styles.organizerTicketInfo}>
                        <Text style={styles.organizerTicketName}>{ticket.nom_type}</Text>
                        <Text style={styles.organizerTicketPrice}>
                          {ticket.est_gratuit ? 'Gratuit' : `${ticket.prix} FCFA`}
                        </Text>
                      </View>
                      {ticket.est_epuise && (
                        <View style={styles.epuiseBadge}>
                          <Text style={styles.epuiseBadgeText}>ÉPUISÉ</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.organizerTicketStats}>
                      <View style={styles.organizerTicketStatRow}>
                        <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                        <Text style={styles.organizerTicketStatText}>
                          {ticket.vendus} vendu{ticket.vendus > 1 ? 's' : ''}
                        </Text>
                      </View>
                      <View style={styles.organizerTicketStatRow}>
                        <Ionicons name="ticket" size={16} color="#FF9800" />
                        <Text style={styles.organizerTicketStatText}>
                          {ticket.disponibles} disponible{ticket.disponibles > 1 ? 's' : ''}
                        </Text>
                      </View>
                      <View style={styles.organizerTicketStatRow}>
                        <Ionicons name="albums" size={16} color={APP_GREEN} />
                        <Text style={styles.organizerTicketStatText}>
                          {ticket.total} total
                        </Text>
                      </View>
                    </View>

                    <View style={styles.progressBarContainer}>
                      <View style={styles.progressBarBg}>
                        <View 
                          style={[
                            styles.progressBarFill, 
                            { width: `${ticket.pourcentage_vendus}%` }
                          ]} 
                        />
                      </View>
                      <Text style={styles.progressBarText}>
                        {ticket.pourcentage_vendus.toFixed(0)}% vendus
                      </Text>
                    </View>

                    {ticket.est_epuise && (
                       <TouchableOpacity 
                         style={styles.addTicketsButton}
                         onPress={() => handleRestockTicket(ticket)}  // ✅ Appelle la nouvelle fonction
                       >
                         <Ionicons name="add-circle" size={18} color="white" />
                         <Text style={styles.addTicketsButtonText}>Ajouter des places</Text>
                        </TouchableOpacity>
                    )}
                  </View>
                ))}

                <TouchableOpacity style={styles.createMoreTicketsButton} onPress={handleCreateTicket}>
                  <Ionicons name="add-circle-outline" size={20} color={APP_GREEN} />
                  <Text style={styles.createMoreTicketsText}>Créer un nouveau type de billet</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Section pour l'organisateur sans billets */}
            {isOrganisateur && noTicketsAtAll && (
              <View style={styles.noTicketsOrganizerCard}>
                <Ionicons name="ticket-outline" size={48} color={APP_GREEN} />
                <Text style={styles.noTicketsOrganizerTitle}>Créez vos premiers billets</Text>
                <Text style={styles.noTicketsOrganizerSub}>
                  Définissez les types de billets et leurs prix pour que les participants puissent s'inscrire
                </Text>
                <TouchableOpacity style={styles.createFirstTicketButton} onPress={handleCreateTicket}>
                  <Ionicons name="add-circle" size={20} color="white" />
                  <Text style={styles.createFirstTicketText}>Créer des billets</Text>
                </TouchableOpacity>
              </View>
            )}

            {userRegistration && !isOrganisateur && (
              <View style={styles.registeredCard}>
                <Ionicons 
                  name={userRegistration.statut === 'confirmed' ? "checkmark-circle" : "time"} 
                  size={48} 
                  color={userRegistration.statut === 'confirmed' ? "#4CAF50" : "#FF9800"} 
                />
                <Text style={styles.registeredTitle}>
                  {userRegistration.statut === 'confirmed' ? '✅ Vous êtes inscrit' : '⏳ Inscription en attente'}
                </Text>
                <Text style={styles.registeredSub}>
                  {userRegistration.statut === 'confirmed' 
                    ? 'Votre inscription a été confirmée. Vous pouvez accéder à votre QR code.' 
                    : 'Votre inscription est en attente de validation par l\'organisateur.'}
                </Text>
                
                {userRegistration.statut === 'confirmed' && (
                  <TouchableOpacity 
                    style={styles.qrButton} 
                    onPress={() => navigation.navigate('MyRegistrations')}
                  >
                    <Ionicons name="qr-code" size={20} color="white" />
                    <Text style={styles.qrButtonText}>Voir mon QR Code</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity 
                  style={styles.viewRegistrationsButton} 
                  onPress={() => navigation.navigate('MyRegistrations')}
                >
                  <Text style={styles.viewRegistrationsText}>Voir mes inscriptions</Text>
                </TouchableOpacity>
              </View>
            )}

            {!userRegistration && !isOrganisateur && (
              <>
                {hasAvailableTickets && (
                  <>
                    <View style={{ marginBottom: 20 }}>
                      <Text style={styles.ticketsTitle}>Choisissez un billet :</Text>

                      {tickets.map((t, index) => {
                        const isSelected = selectedTicket?.id === t.id;
  
                        return (
                          <TouchableOpacity
                            key={t.id || index}
                            style={[
                              styles.ticketCard,
                              isSelected && styles.ticketCardSelected,
                              t.est_epuise && styles.ticketCardSoldOut
                            ]}
                            onPress={() => {
                              if (t.est_epuise) {
                                Alert.alert(
                                  "Billet épuisé",
                                  `Le billet "${t.nom_type}" n'est plus disponible.`,
                                  [
                                    { text: "OK" },
                                    { 
                                      text: "Contacter l'organisateur",
                                      onPress: () => navigation.navigate("Chat", {
                                        receiver: { id: event.organisateur },
                                        messageAuto: `Bonjour 👋,

Je suis intéressé(e) par ton événement **${event.titre}**, mais le billet *${t.nom_type}* (${t.est_gratuit ? 'Gratuit' : t.prix + ' FCFA'}) est épuisé.

Serait-il possible d'augmenter le stock pour que je puisse m'inscrire ?

Merci ! 🎟️`
                                      })
                                    }
                                  ]
                                );
                              } else {
                                setSelectedTicket(t);
                              }
                            }}
                          >
                            <View style={styles.ticketContent}>
                              <View style={styles.ticketInfo}>
                                <Text style={[
                                  styles.ticketName,
                                  t.est_epuise && styles.ticketNameSoldOut
                                ]}>
                                  {t.nom_type}
                                </Text>
                                <Text style={[
                                  styles.ticketPrice,
                                  t.est_epuise && styles.ticketPriceSoldOut
                                ]}>
                                  {t.est_gratuit ? 'Gratuit' : `${t.prix} FCFA`}
                                </Text>
                              </View>
                              {t.est_epuise ? (
                                <View style={styles.soldOutBadge}>
                                  <Text style={styles.soldOutBadgeText}>ÉPUISÉ</Text>
                                </View>
                              ) : (
                                isSelected && (
                                  <Ionicons name="checkmark-circle" size={28} color={APP_GREEN} />
                                )
                              )}
                            </View>
                            <Text style={[
                              styles.ticketAvailability,
                              t.est_epuise && styles.ticketAvailabilitySoldOut
                            ]}>
                              {t.est_epuise 
                                ? '0 place disponible - Contactez l\'organisateur' 
                                : `${t.disponibles} place${t.disponibles > 1 ? 's' : ''} disponible${t.disponibles > 1 ? 's' : ''}`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <TouchableOpacity 
                      style={[
                        styles.participerButton,
                        !selectedTicket && styles.participerButtonDisabled
                      ]} 
                      onPress={handleRegister}
                      disabled={!selectedTicket}
                    >
                      <Ionicons name="ticket" size={24} color="white" />
                      <Text style={styles.participerText}>
                        {selectedTicket ? 'Participer' : 'Choisissez un billet'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                {hasTicketsButSoldOut && (
                  <View style={styles.soldOutCard}>
                    <Ionicons name="close-circle" size={48} color="#FF6B6B" />
                    <Text style={styles.soldOutTitle}>Tous les billets sont épuisés</Text>
                    <Text style={styles.soldOutSub}>
                      Cet événement affiche complet pour le moment
                    </Text>
                  </View>
                )}

                {noTicketsAtAll && (
                  <View style={styles.noTicketsCard}>
                    <Ionicons name="ticket-outline" size={48} color="#ccc" />
                    <Text style={styles.noTicketsTitle}>Aucun billet disponible</Text>
                    <Text style={styles.noTicketsSub}>
                      L'organisateur n'a pas encore créé de billets pour cet événement
                    </Text>
                  </View>
                )}
              </>
            )}

            {isOrganisateur && (
              <>
                {(hasTicketsButSoldOut || noTicketsAtAll) && (
                  <TouchableOpacity style={styles.createTicketButton} onPress={handleCreateTicket}>
                    <Ionicons name="add-circle" size={20} color="white" />
                    <Text style={styles.createTicketText}>
                      {noTicketsAtAll ? 'Créer des billets' : 'Créer de nouveaux billets'}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.editButton} onPress={handleEditEvent}>
                  <Ionicons name="create-outline" size={20} color="white" />
                  <Text style={styles.editButtonText}>Modifier l'événement</Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.commentsSection}>
              <CommentsSection eventId={event.id} />
            </View>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 40 }}
      />

      {showTicketModal && (
  <CreateTicketModal
    visible={showTicketModal}
    mode={modalMode}  // ✅ Passer le mode
    existingTicket={ticketToRestock}  // ✅ Passer le billet à réapprovisionner
    onClose={() => {
      setShowTicketModal(false);
      setModalMode('create');
      setTicketToRestock(null);
    }}
    onSave={handleSaveTickets}
  />
)}
    </>
  );
}

const formatDateRange = (dateDebut, dateFin) => {
  if (!dateDebut) return 'Date non définie';

  const debut = new Date(dateDebut.replace(' ', 'T'));
  
  if (!dateFin || dateFin === null || dateFin === undefined || dateFin === '') {
    return debut.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  const fin = new Date(dateFin.replace(' ', 'T'));
  const debutDate = debut.toISOString().split('T')[0];
  const finDate = fin.toISOString().split('T')[0];
  
  if (debutDate === finDate) {
    return debut.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  const diffHeures = (fin - debut) / (1000 * 60 * 60);
  
  if (diffHeures === 24 && debut.getHours() === fin.getHours() && debut.getMinutes() === fin.getMinutes()) {
    return debut.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return `${debut.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} au ${fin.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;
};

// Les styles restent identiques
const styles = StyleSheet.create({
  
  container: { flex: 1, backgroundColor: LIGHT_GREEN_BG, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: 'white',
    margin: 15,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  coverImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 15,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: APP_GREEN,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 10,
  },
  categoryText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  infoGrid: {
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoValue: {
    fontSize: 15,
    color: '#666',
    marginLeft: 10,
    flex: 1,
  },
  descriptionContainer: {
    marginBottom: 20,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  description: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 25,
    padding: 15,
    backgroundColor: LIGHT_GREEN_BG,
    borderRadius: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: APP_GREEN,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  registeredCard: {
    backgroundColor: '#E8F5E9',
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  registeredTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2E7D32',
    marginTop: 10,
    marginBottom: 5,
  },
  registeredSub: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
  },
  qrButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  qrButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  viewRegistrationsButton: {
    paddingVertical: 10,
  },
  viewRegistrationsText: {
    color: APP_GREEN,
    fontWeight: '600',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  ticketsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  ticketCard: {
    backgroundColor: LIGHT_GREEN_BG,
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ticketCardSelected: {
    borderColor: APP_GREEN,
    backgroundColor: '#E8F8F8',
  },
  ticketContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  ticketInfo: {
    flex: 1,
  },
  ticketName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  ticketPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: APP_GREEN,
  },
  ticketAvailability: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
  ticketCardSoldOut: {
    backgroundColor: '#F5F5F5',
    opacity: 0.7,
  },
  ticketNameSoldOut: {
    color: '#999',
    textDecorationLine: 'line-through',
  },
  ticketPriceSoldOut: {
    color: '#999',
  },
  ticketAvailabilitySoldOut: {
    color: '#FF6B6B',
    fontWeight: '600',
  },
  soldOutBadge: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  soldOutBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  participerButton: {
    backgroundColor: APP_GREEN,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  participerButtonDisabled: {
    backgroundColor: '#ccc',
  },
  participerText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  soldOutCard: {
    backgroundColor: '#FFE5E5',
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#FF6B6B',
  },
  soldOutTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FF6B6B',
    marginTop: 10,
    marginBottom: 5,
  },
  soldOutSub: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
  },
  noTicketsCard: {
    backgroundColor: LIGHT_GREEN_BG,
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  noTicketsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: APP_GREEN,
    marginTop: 10,
    marginBottom: 5,
  },
  noTicketsSub: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
  },
  createTicketButton: {
    backgroundColor: APP_GREEN,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  createTicketText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  commentsSection: {
    marginTop: 20,
  },
  editButton: {
    backgroundColor: '#6c757d',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  editButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorText: {
    fontSize: 18,
    color: '#999',
    textAlign: 'center',
  },
organizerSection: {
  backgroundColor: LIGHT_GREEN_BG,
  padding: 20,
  borderRadius: 12,
  marginBottom: 20,
},
organizerHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: 15,
},
organizerTitle: {
  fontSize: 20,
  fontWeight: 'bold',
  color: APP_GREEN,
  marginLeft: 10,
},
ticketStatsCard: {
  flexDirection: 'row',
  backgroundColor: 'white',
  borderRadius: 10,
  padding: 15,
  marginBottom: 20,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 3,
  elevation: 2,
},
ticketStatItem: {
  flex: 1,
  alignItems: 'center',
},
ticketStatNumber: {
  fontSize: 24,
  fontWeight: 'bold',
  color: APP_GREEN,
},
ticketStatLabel: {
  fontSize: 11,
  color: '#666',
  marginTop: 4,
},
ticketStatDivider: {
  width: 1,
  backgroundColor: '#E0E0E0',
  marginHorizontal: 10,
},
ticketsListTitle: {
  fontSize: 16,
  fontWeight: '600',
  color: '#333',
  marginBottom: 12,
},
organizerTicketCard: {
  backgroundColor: 'white',
  padding: 15,
  borderRadius: 10,
  marginBottom: 12,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.05,
  shadowRadius: 2,
  elevation: 2,
},
organizerTicketCardEpuise: {
  borderWidth: 2,
  borderColor: '#FF6B6B',
},
organizerTicketHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 12,
},
organizerTicketInfo: {
  flex: 1,
},
organizerTicketName: {
  fontSize: 16,
  fontWeight: '600',
  color: '#333',
  marginBottom: 4,
},
organizerTicketPrice: {
  fontSize: 18,
  fontWeight: 'bold',
  color: APP_GREEN,
},
epuiseBadge: {
  backgroundColor: '#FF6B6B',
  paddingHorizontal: 10,
  paddingVertical: 5,
  borderRadius: 12,
},
epuiseBadgeText: {
  color: 'white',
  fontSize: 11,
  fontWeight: 'bold',
},
organizerTicketStats: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginBottom: 12,
},
organizerTicketStatRow: {
  flexDirection: 'row',
  alignItems: 'center',
},
organizerTicketStatText: {
  fontSize: 13,
  color: '#666',
  marginLeft: 5,
},
progressBarContainer: {
  marginTop: 8,
},
progressBarBg: {
  height: 8,
  backgroundColor: '#E0E0E0',
  borderRadius: 4,
  overflow: 'hidden',
},
progressBarFill: {
  height: '100%',
  backgroundColor: '#4CAF50',
  borderRadius: 4,
},
progressBarText: {
  fontSize: 11,
  color: '#666',
  marginTop: 4,
  textAlign: 'right',
},
addTicketsButton: {
  backgroundColor: APP_GREEN,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 10,
  paddingHorizontal: 15,
  borderRadius: 8,
  marginTop: 12,
  gap: 6,
},
addTicketsButtonText: {
  color: 'white',
  fontWeight: '600',
  fontSize: 14,
},
createMoreTicketsButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 12,
  paddingHorizontal: 15,
  borderRadius: 8,
  borderWidth: 2,
  borderColor: APP_GREEN,
  borderStyle: 'dashed',
  marginTop: 10,
  gap: 8,
},
createMoreTicketsText: {
  color: APP_GREEN,
  fontWeight: '600',
  fontSize: 15,
},
noTicketsOrganizerCard: {
  backgroundColor: LIGHT_GREEN_BG,
  padding: 25,
  borderRadius: 12,
  alignItems: 'center',
  marginBottom: 20,
},
noTicketsOrganizerTitle: {
  fontSize: 18,
  fontWeight: '600',
  color: APP_GREEN,
  marginTop: 10,
  marginBottom: 5,
},
noTicketsOrganizerSub: {
  fontSize: 14,
  color: '#666',
  textAlign: 'center',
  marginBottom: 15,
},
createFirstTicketButton: {
  backgroundColor: APP_GREEN,
  paddingHorizontal: 20,
  paddingVertical: 12,
  borderRadius: 8,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
},
createFirstTicketText: {
  color: 'white',
  fontWeight: 'bold',
  fontSize: 16,
},
});