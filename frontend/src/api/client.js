import axios from 'axios';
export const TOKEN_KEY = 'medicare_token'; // only the JWT is stored client-side; all data comes from the API
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1' });
api.interceptors.request.use((c) => { const t = localStorage.getItem(TOKEN_KEY); if (t) c.headers.Authorization = `Bearer ${t}`; return c; });
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !e.config.url.startsWith('/auth/login')) { localStorage.removeItem(TOKEN_KEY); window.location.assign('/login'); }
  return Promise.reject(e);
});
export const errMsg = (e) => {
  const d = e.response?.data;
  if (d?.errors) return Object.values(d.errors).flat().join(', ');
  return d?.message || (e.request ? 'Cannot reach the server' : 'Something went wrong');
};
export default api;
