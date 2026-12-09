import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Spinner, EmptyState, ErrorState, StatusBadge, Pagination, useToast } from '../../components/common/UI.jsx';

export default function Orders() {
  const { user } = useAuth(); const toast = useToast(); const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  const [meta, setMeta] = useState(null); const [page, setPage] = useState(1);
  const load = useCallback(() => { setErr(''); api.get('/orders', { params: { page } }).then((r) => { setRows(r.data.data); setMeta(r.data.meta); }).catch((e) => setErr(errMsg(e))); }, [page]);
  useEffect(load, [load]);
  const act = async (id, what) => {
    if (what === 'cancel' && !window.confirm('Cancel this order? Stock will be restored.')) return;
    try { await api.patch(`/orders/${id}/${what}`); toast('Order updated'); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  if (err) return <ErrorState text={err} onRetry={load} />;
  if (!rows) return <Spinner />;
  const staff = user.role !== 'PATIENT';
  return (
    <div className="space-y-3"><h1 className="text-xl font-semibold text-navy-900">{staff ? 'Orders' : 'My orders'}</h1>
      {rows.length === 0 ? <EmptyState text="No orders yet" /> : rows.map((o) => (
        <div key={o.id} className="card space-y-1">
          <div className="flex items-center justify-between"><div className="font-medium">{staff && `${o.patient.user.name} · `}{format(new Date(o.createdAt), 'dd MMM yyyy')} · ₹{Number(o.totalAmount)}</div><StatusBadge status={o.status} /></div>
          <div className="text-sm text-slate-600">{o.items.map((i) => `${i.medicine.name} ×${i.quantity}`).join(', ')}</div>
          {o.prescriptionId && staff && <a className="text-xs text-brand-600 underline" href={`/prescriptions/${o.prescriptionId}`}>View prescription</a>}
          {o.status === 'PENDING' && <div className="flex gap-2 pt-1">
            {staff && <button className="btn-primary" onClick={() => act(o.id, 'fulfil')}>Mark delivered</button>}
            <button className="btn-danger" onClick={() => act(o.id, 'cancel')}>Cancel</button></div>}
        </div>))}
      {meta && meta.total > meta.pageSize && <Pagination page={meta.page} total={meta.total} pageSize={meta.pageSize} onChange={setPage} />}
    </div>);
}
