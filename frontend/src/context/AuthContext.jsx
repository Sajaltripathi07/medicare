import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { TOKEN_KEY } from '../api/client.js';
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem(TOKEN_KEY));
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api.get('/auth/me').then((r) => setUser(r.data.data)).catch(() => localStorage.removeItem(TOKEN_KEY)).finally(() => setLoading(false));
  }, []);
  const authenticate = useCallback((data) => { localStorage.setItem(TOKEN_KEY, data.token); setUser(data.user); return data.user; }, []);
  const login = async (email, password) => authenticate((await api.post('/auth/login', { email, password })).data.data);
  const register = async (body) => authenticate((await api.post('/auth/register', body)).data.data);
  const logout = () => { localStorage.removeItem(TOKEN_KEY); setUser(null); };
  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
