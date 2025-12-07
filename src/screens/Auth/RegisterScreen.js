import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { authAPI } from '../../api/axiosConfig';
import { AuthContext } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const APP_GREEN = "#118186ff";
const LIGHT_GREEN_BG = "#E8F5F5";

// ✅ CORRECTION : Composant InputField DÉFINI EN DEHORS
const InputField = ({ 
  icon, 
  placeholder, 
  value, 
  onChangeText, 
  keyboardType, 
  autoCapitalize, 
  secureTextEntry, 
  showToggle, 
  onToggleSecure, 
  field,
  focusedInput,
  setFocusedInput 
}) => (
  <View style={[
    styles.inputContainer,
    focusedInput === field && styles.inputContainerFocused
  ]}>
    <Ionicons 
      name={icon} 
      size={20} 
      color={focusedInput === field ? APP_GREEN : '#6b7280'} 
      style={styles.inputIcon}
    />
    <TextInput
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor="#9ca3af"
      value={value}
      onChangeText={onChangeText}
      keyboardType={keyboardType || 'default'}
      autoCapitalize={autoCapitalize || 'none'}
      secureTextEntry={secureTextEntry}
      onFocus={() => setFocusedInput(field)}
      onBlur={() => setFocusedInput(null)}
    />
    {showToggle && (
      <TouchableOpacity onPress={onToggleSecure} style={styles.eyeButton}>
        <Ionicons 
          name={secureTextEntry ? "eye-off-outline" : "eye-outline"} 
          size={20} 
          color="#6b7280"
        />
      </TouchableOpacity>
    )}
  </View>
);

export default function RegisterScreen({ navigation }) {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    password2: '',
    first_name: '',
    last_name: '',
    telephone: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPassword2, setShowPassword2] = useState(false);
  const [focusedInput, setFocusedInput] = useState(null);

  const { register } = useContext(AuthContext);

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleRegister = async () => {
    if (!formData.username || !formData.email || !formData.password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }
    if (formData.password !== formData.password2) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return;
    }
    if (formData.password.length < 8) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    setLoading(true);
    try {
      if (register) {
        await register(formData);
      } else {
        await authAPI.register(formData);
      }

      Alert.alert(
        'Succès',
        'Compte créé avec succès ! Vous pouvez maintenant vous connecter.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch (error) {
      const errorMsg = error.response?.data
        ? Object.values(error.response.data).flat().join('\n')
        : 'Une erreur est survenue';
      Alert.alert('Erreur', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <LinearGradient
        colors={[APP_GREEN, '#15999e', '#1aafb4']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {/* Header compact */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.logoContainer}>
            <Ionicons name="person-add" size={35} color="#fff" />
          </View>
          <Text style={styles.appName}>Créer un compte</Text>
        </View>

        {/* Card avec formulaire */}
        <View style={styles.card}>
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.title}>Inscription</Text>
            <Text style={styles.subtitle}>Rejoignez-nous et découvrez des événements incroyables</Text>

            <InputField
              icon="person-outline"
              placeholder="Nom d'utilisateur *"
              value={formData.username}
              onChangeText={(value) => handleChange('username', value)}
              field="username"
              focusedInput={focusedInput}
              setFocusedInput={setFocusedInput}
            />

            <InputField
              icon="mail-outline"
              placeholder="Email *"
              value={formData.email}
              onChangeText={(value) => handleChange('email', value)}
              keyboardType="email-address"
              field="email"
              focusedInput={focusedInput}
              setFocusedInput={setFocusedInput}
            />

            <View style={styles.row}>
              <View style={styles.halfInput}>
                <InputField
                  icon="person-outline"
                  placeholder="Prénom"
                  value={formData.first_name}
                  onChangeText={(value) => handleChange('first_name', value)}
                  autoCapitalize="words"
                  field="first_name"
                  focusedInput={focusedInput}
                  setFocusedInput={setFocusedInput}
                />
              </View>
              <View style={styles.halfInput}>
                <InputField
                  icon="person-outline"
                  placeholder="Nom"
                  value={formData.last_name}
                  onChangeText={(value) => handleChange('last_name', value)}
                  autoCapitalize="words"
                  field="last_name"
                  focusedInput={focusedInput}
                  setFocusedInput={setFocusedInput}
                />
              </View>
            </View>

            <InputField
              icon="call-outline"
              placeholder="Téléphone"
              value={formData.telephone}
              onChangeText={(value) => handleChange('telephone', value)}
              keyboardType="phone-pad"
              field="telephone"
              focusedInput={focusedInput}
              setFocusedInput={setFocusedInput}
            />

            <InputField
              icon="lock-closed-outline"
              placeholder="Mot de passe *"
              value={formData.password}
              onChangeText={(value) => handleChange('password', value)}
              secureTextEntry={!showPassword}
              showToggle={true}
              onToggleSecure={() => setShowPassword(!showPassword)}
              field="password"
              focusedInput={focusedInput}
              setFocusedInput={setFocusedInput}
            />

            <InputField
              icon="lock-closed-outline"
              placeholder="Confirmer le mot de passe *"
              value={formData.password2}
              onChangeText={(value) => handleChange('password2', value)}
              secureTextEntry={!showPassword2}
              showToggle={true}
              onToggleSecure={() => setShowPassword2(!showPassword2)}
              field="password2"
              focusedInput={focusedInput}
              setFocusedInput={setFocusedInput}
            />

            {/* Info mot de passe */}
            <View style={styles.passwordInfo}>
              <Ionicons name="information-circle-outline" size={16} color="#6b7280" />
              <Text style={styles.passwordInfoText}>
                Le mot de passe doit contenir au moins 8 caractères
              </Text>
            </View>

            {/* Bouton inscription */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={loading ? ['#9ca3af', '#9ca3af'] : [APP_GREEN, '#15999e']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Text style={styles.buttonText}>Créer mon compte</Text>
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Lien connexion */}
            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.linkText}>
                Déjà un compte ? <Text style={styles.linkTextBold}>Se connecter</Text>
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 20,
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 50,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  appName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  scrollContent: {
    padding: 25,
    paddingTop: 30,
    paddingBottom: 40,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 25,
    lineHeight: 18,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 14,
    paddingHorizontal: 15,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  inputContainerFocused: {
    borderColor: APP_GREEN,
    backgroundColor: LIGHT_GREEN_BG,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: '#1f2937',
  },
  eyeButton: {
    padding: 5,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  halfInput: {
    flex: 1,
  },
  passwordInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: LIGHT_GREEN_BG,
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
    gap: 8,
  },
  passwordInfoText: {
    flex: 1,
    fontSize: 12,
    color: '#6b7280',
  },
  button: {
    marginTop: 5,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: APP_GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  linkButton: {
    marginTop: 20,
    alignItems: 'center',
    marginBottom: 10,
  },
  linkText: {
    fontSize: 14,
    color: '#6b7280',
  },
  linkTextBold: {
    color: APP_GREEN,
    fontWeight: 'bold',
  },
});