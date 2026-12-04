import api from './axios';

/**
 * Fetch the logged-in user's previously submitted WhatsApp group.
 */
export const getUserWhatsAppGroup = async () => {
  const response = await api.get('/user/whatsapp-group');
  return response.data;
};

/**
 * Create or update the logged-in user's WhatsApp group submission.
 */
export const saveUserWhatsAppGroup = async (payload) => {
  const response = await api.post('/user/whatsapp-group', payload);
  return response.data;
};

/**
 * Fetch active business links configured in Admin Platform Master Settings.
 */
export const getBusinessLinks = async () => {
  const response = await api.get('/business-links');
  return response.data;
};
