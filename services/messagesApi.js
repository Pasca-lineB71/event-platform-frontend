import api from "../src/api/axiosConfig";

export default {

  async getAll() {
    const response = await api.get("/messagerie/");
    return response.data; // ✅ Retourne directement les données
  },

  async getMessages(userId) {
    const response = await api.get(`/messagerie/?user=${userId}`);
    return response.data; // ✅ Retourne directement les données
  },

  async getReceived() {
    const response = await api.get("/messagerie/recus/");
    return response.data;
  },

  async getSent() {
    const response = await api.get("/messagerie/envoyes/");
    return response.data;
  },

  async markAsRead(id) {
    const response = await api.post(`/messagerie/${id}/marquer_lu/`);
    return response.data;
  },

  async sendMessage(data) {
    const response = await api.post("/messagerie/", data);
    return response.data;
  },

  async deleteConversation(userId) {
    const response = await api.delete(`/messagerie/conversation/${userId}/`);
    return response.data;
  },

  async getUnreadCount() {
    const response = await api.get("/messagerie/unread_count/");
    return response.data;
  },

  async getConversations() {
    const response = await api.get("/messagerie/conversations/");
    return response.data;
  },

  async deleteMessage(messageId) {
    const response = await api.delete(`/messagerie/${messageId}/`);
    return response.data;
  }
};