import api from './axios';

export const getRootSponsorInfo = async () => {
  const response = await api.get('/admin/staff/root-sponsor');
  return response.data;
};

export const registerStaffMember = async (payload) => {
  const response = await api.post('/admin/staff/register', payload);
  return response.data;
};

export const getStaffMembers = async (params = {}) => {
  const response = await api.get('/admin/staff', { params });
  return response.data;
};

