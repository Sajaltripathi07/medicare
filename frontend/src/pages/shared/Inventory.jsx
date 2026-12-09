import { useEffect, useState, useCallback } from 'react';
import api, { errMsg } from '../../api/client.js';
import { Spinner, EmptyState, ErrorState, useToast } from '../../components/common/UI.jsx';

const blank = { name: '', category: '', price: '', stock: '', expiryDate: '', description: '' };
export default function Inventory() {
  const toast = useToast(); const [filter, setFilter] = useState(''); const [q, setQ] = useState(''); const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  const [form, setForm] = useState(blank); const [edits, setEdits] = useState({});
  const load = useCallback(() => { setErr(''); api.get('/medicines/inventory', { params: { filter: filter || undefined } }).then((r) => setRows(r.data.data)).catch((e) => setErr(errMsg(e))); }, [filter]);
  useEffect(load, [load]);
  const save = async (id, body, msg = 'Saved') => { try { await api.patch(`/medicines/${id}`, body); toast(msg); setEdits((e) => ({ ...e, [id]: undefined })); load(); } catch (e) { toast(errMsg(e), 'error'); } };
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/medicines', { ...form, price: Number(form.price), stock: Number(form.stock), description: form.description || undefined }); toast('Medicine added'); setForm(blank); load(); }
    catch (er) { toast(errMsg(er), 'error'); }
  };
  const today = new Date().toISOString().slice(0, 10);
  const view = (rows || []).filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4"><h1 className="text-xl font-semibold text-navy-900">Inventory</h1>
      <form onSubmit={add} className="card grid grid-cols-2 gap-2 md:grid-cols-6">
        {[['name', 'Name'], ['category', 'Category'], ['price', 'Price ₹', 'number'], ['stock', 'Stock', 'number'], ['expiryDate', 'Expiry', 'date']].map(([k, l, t]) => (
          <input key={k} required className="input" type={t || 'text'} min={t === 'number' ? 0 : undefined} step={k === 'price' ? '0.01' : undefined} placeholder={l} title={l} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />))}
        <button className="btn-primary">Add medicine</button></form>
      <div className="flex gap-2"><input className="input" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-40" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All</option><option value="low">Low stock</option><option value="expired">Expired</option></select></div>
      {err ? <ErrorState text={err} onRetry={load} /> : !rows ? <Spinner /> : view.length === 0 ? <EmptyState text="No medicines" /> : view.map((m) => {
        const ed = edits[m.id] || { stock: m.stock, price: Number(m.price) };
        return (<div key={m.id} className={`card flex flex-wrap items-center justify-between gap-2 ${!m.isActive ? 'opacity-60' : ''}`}>
          <div><div className="font-medium">{m.name} <span className="text-xs text-slate-500">{m.category}</span></div>
            <div className="text-xs">{m.stock < 10 && <span className="mr-2 text-amber-600">Low stock</span>}{m.expiryDate.slice(0, 10) < today && <span className="mr-2 text-red-600">Expired</span>}Exp {m.expiryDate.slice(0, 10)}</div></div>
          <div className="flex items-center gap-2">
            <input className="input w-20" type="number" min="0" title="Stock" value={ed.stock} onChange={(e) => setEdits({ ...edits, [m.id]: { ...ed, stock: e.target.value } })} />
            <input className="input w-24" type="number" min="0.01" step="0.01" title="Price" value={ed.price} onChange={(e) => setEdits({ ...edits, [m.id]: { ...ed, price: e.target.value } })} />
            <button className="btn-outline" onClick={() => save(m.id, { stock: Number(ed.stock), price: Number(ed.price) })}>Save</button>
            <button className="btn-danger" onClick={() => save(m.id, { isActive: !m.isActive }, m.isActive ? 'Deactivated' : 'Activated')}>{m.isActive ? 'Deactivate' : 'Activate'}</button></div></div>);
      })}
    </div>);
}
