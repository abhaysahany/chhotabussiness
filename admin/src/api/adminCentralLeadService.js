import api from './axios';

export const getCentralLeadAnalytics = async (params = {}) => {
  const res = await api.get('/admin/central-leads/analytics', { params });
  return res.data;
};

export const getCentralLeads = async (params = {}) => {
  const res = await api.get('/admin/central-leads', { params });
  return res.data;
};

export const getCentralLeadDetail = async (id) => {
  const res = await api.get(`/admin/central-leads/${id}`);
  return res.data;
};

export const approveCentralLead = async (id, remark = '') => {
  const res = await api.post(`/admin/central-leads/${id}/approve`, { remark });
  return res.data;
};

export const rejectCentralLead = async (id, reason) => {
  const res = await api.post(`/admin/central-leads/${id}/reject`, { reason });
  return res.data;
};

export const updateCentralLeadStatus = async (id, payload) => {
  const res = await api.patch(`/admin/central-leads/${id}/status`, payload);
  return res.data;
};

export const updateCentralLeadFinancials = async (id, payload) => {
  const res = await api.patch(`/admin/central-leads/${id}/financials`, payload);
  return res.data;
};

export const addCentralLeadFollowUp = async (id, payload) => {
  const res = await api.post(`/admin/central-leads/${id}/follow-ups`, payload);
  return res.data;
};

export const updateCentralLeadNotes = async (id, payload) => {
  const res = await api.patch(`/admin/central-leads/${id}/notes`, payload);
  return res.data;
};

export const deleteCentralLead = async (id) => {
  const res = await api.delete(`/admin/central-leads/${id}`);
  return res.data;
};
