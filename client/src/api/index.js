import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tt_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tt_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const facultyApi = {
  getAll: () => api.get('/faculty'),
  create: (data) => api.post('/faculty', data),
  update: (id, data) => api.put(`/faculty/${id}`, data),
  remove: (id) => api.delete(`/faculty/${id}`),
};

export const subjectApi = {
  getAll: () => api.get('/subjects'),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  remove: (id) => api.delete(`/subjects/${id}`),
};

export const classApi = {
  getAll: () => api.get('/classes'),
  create: (data) => api.post('/classes', data),
  update: (id, data) => api.put(`/classes/${id}`, data),
  remove: (id) => api.delete(`/classes/${id}`),
};

export const timetableApi = {
  generate: (classIds) => api.post('/timetable/generate', { classIds }),
  getByClass: (classId) => api.get(`/timetable/${classId}`),
  getByFaculty: (facultyId) => api.get(`/timetable/faculty/${facultyId}`),
  updateSlot: (classId, day, period, data) => api.patch(`/timetable/${classId}/${day}/${period}`, data),
  clearAll: () => api.delete('/timetable/clear'),
};

export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
};

export const settingsApi = {
  getAll: () => api.get('/settings'),
  bulkUpsert: (items) => api.put('/settings', items),
  remove: (key) => api.delete(`/settings/${key}`),
};

export const timeSlotApi = {
  getAll: () => api.get('/timeslots'),
  bulkUpdate: (slots) => api.put('/timeslots', slots),
};

export default api;
