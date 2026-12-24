import api from './axios';

/**
 * Fetch active Commission Settings configuration for a profile ('normal' | 'advertiser')
 * along with dynamic level column metadata and both profiles' summary data.
 */
export const getGlobalCommissionSettings = async (profile = 'normal') => {
  const response = await api.get('/admin/commission-settings', {
    params: { profile },
  });
  return response.data;
};

/**
 * Update Commission Settings record for a profile ('normal' | 'advertiser').
 * Requires Admin authentication and exact 100% total distribution.
 */
export const saveGlobalCommissionSettings = async (settingsData) => {
  const response = await api.post('/admin/commission-settings', settingsData);
  return response.data;
};
