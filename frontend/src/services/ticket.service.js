import api from "./api";

// Get all tickets
export const getAllTickets = async () => {
  const res = await api.get("/tickets");
  return res.data;
};

// Create ticket
export const createTicket = async (data) => {
  const res = await api.post("/tickets", data);
  return res.data;
};

export const assignTicket = async (ticketId, engineerId) => {
  const res = await api.post("/tickets/assign", { ticketId, engineerId });
  return res.data;
};

export const startTimer = async (ticketId) => {
  const res = await api.post(`/tickets/${ticketId}/start`);
  return res.data;
};

export const stopTimer = async (ticketId) => {
  const res = await api.post(`/tickets/${ticketId}/stop`);
  return res.data;
};

export const signTicket = async (ticketId, signData) => {
  const res = await api.post(`/tickets/${ticketId}/sign`, signData);
  return res.data;
};

export const getUsers = async (role) => {
  const res = await api.get(`/users${role ? `?role=${role}` : ''}`);
  return res.data;
};