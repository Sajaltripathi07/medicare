import { createContext, useContext, useState, useCallback } from 'react';
import { Loader2, Inbox, AlertTriangle } from 'lucide-react';

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((msg, type = 'success') => {
    const id = Math.random(); setItems((i) => [...i, { id, msg, type }]);
    setTimeout(() => setItems((i) => i.filter((x) => x.id !== id)), 4000);
  }, []);
  return (<ToastCtx.Provider value={push}>{children}
    <div className="fixed right-4 top-4 z-50 space-y-2">{items.map((t) => (
      <div key={t.id} className={`rounded-lg px-4 py-2 text-sm text-white shadow ${t.type === 'error' ? 'bg-red-600' : 'bg-brand-600'}`}>{t.msg}</div>))}</div>
  </ToastCtx.Provider>);
}
export const Spinner = () => <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-brand-600" /></div>;
export const EmptyState = ({ text = 'Nothing here yet' }) => <div className="flex flex-col items-center gap-2 p-10 text-slate-500"><Inbox className="h-8 w-8" />{text}</div>;
export const ErrorState = ({ text, onRetry }) => (
  <div className="flex flex-col items-center gap-2 p-10 text-red-600"><AlertTriangle className="h-8 w-8" />{text}
    {onRetry && <button className="btn-outline" onClick={onRetry}>Retry</button>}</div>);
const COLORS = { CONFIRMED: 'bg-blue-100 text-blue-700', COMPLETED: 'bg-green-100 text-green-700', CANCELLED: 'bg-slate-200 text-slate-600',
  NO_SHOW: 'bg-amber-100 text-amber-700', PENDING: 'bg-amber-100 text-amber-700', DELIVERED: 'bg-green-100 text-green-700' };
export const StatusBadge = ({ status }) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COLORS[status] || 'bg-slate-100'}`}>{status.replace('_', ' ')}</span>;
export const KPI = ({ label, value }) => <div className="card"><div className="text-xs uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold text-navy-900">{value}</div></div>;
export const Pagination = ({ page, total, pageSize, onChange }) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (<div className="flex items-center justify-between pt-3 text-sm">
    <button className="btn-outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
    <span>Page {page} of {pages}</span>
    <button className="btn-outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button></div>);
};
export const Field = ({ label, error, children }) => (
  <label className="block text-sm"><span className="mb-1 block font-medium">{label}</span>{children}{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>);
