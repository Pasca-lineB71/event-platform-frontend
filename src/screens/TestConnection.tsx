import { useEffect } from "react";
import { View, Text } from "react-native";
import apiClient from "../api/apiClient";

export default function TestConnection() {
  useEffect(() => {
    apiClient.get('/events/')
      .then(res => console.log("✅ API OK :", res.data))
      .catch(err => console.log("❌ Erreur API :", err.message));
  }, []);

  return (
    <View style={{ padding: 20 }}>
      <Text>Test de connexion API...</Text>
    </View>
  );
}
