import api from './axios';

/**
 * Fetch Level 1 Direct Connections from MySQL Database
 */
export const getDirectConnections = async (params = {}) => {
  const response = await api.get('/user/network/direct', { params });
  return response.data;
};

/**
 * Fetch 2-Level Team Connections (Level 1 & Level 2) from MySQL Database
 */
export const getTeamConnections = async (params = {}) => {
  const response = await api.get('/user/network/team', { params });
  return response.data;
};

/**
 * Fetch 2-Level Genealogy Tree Structure (Max Level 2) from MySQL Database
 */
export const getGenealogyTree = async (params = {}) => {
  const response = await api.get('/user/network/genealogy', { params });
  return response.data;
};

export const sendReferralEmailInvite = async (payload) => {
  const response = await api.post('/user/network/send-email-invite', payload);
  return response.data;
};
