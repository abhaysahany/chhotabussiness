import api from './axios';

/**
 * Fetch all WhatsApp groups submitted by the logged-in user.
 */
export const getUserWhatsAppGroup = async () => {
  const response = await api.get('/user/whatsapp-group');
  return response.data;
};

/**
 * Fetch a specific WhatsApp group owned by the logged-in user.
 */
export const getUserWhatsAppGroupById = async (id) => {
  const response = await api.get(`/user/whatsapp-group/${id}`);
  return response.data;
};

/**
 * Create a new WhatsApp group submission, or update an existing group when id is supplied.
 */
export const saveUserWhatsAppGroup = async (payload, id = null) => {
  if (id !== null && id !== undefined && id !== '') {
    const response = await api.put(`/user/whatsapp-group/${id}`, payload);
    return response.data;
  }
  const response = await api.post('/user/whatsapp-group', payload);
  return response.data;
};

/**
 * Fetch active business/social platform links configured in Admin Platform Master Settings.
 */
export const getBusinessLinks = async () => {
  const response = await api.get('/business-links');
  return response.data;
};
