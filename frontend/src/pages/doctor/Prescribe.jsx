import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../api/client.js';
import { useToast } from '../../components/common/UI.jsx';

export default function Prescribe() {
  const { appointmentId, id: rxId } = useParams(); const nav = useNavigate(); const toast = useToast();
  const [q, setQ] = useState(''); const [found, setFound] = useState([]); const [items, setItems] = useState([]);
  const [notes, setNotes] = useState(''); const [advice, setAdvice] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!rxId) return;
    api.get(`/prescriptions/${rxId}`).then((r) => { const p = r.data.data; setItems(p.items.map((i) => ({ medicine: i.medicine, dose: i.dose, frequency: i.frequency, duration: i.duration, quantity: i.quantity }))); setNotes(p.notes || ''); setAdvice(p.advice || ''); }).catch((e) => toast(errMsg(e), 'error'));
  }, [rxId]);
  useEffect(() => {
    if (q.length < 2) return setFound([]);
    const t = setTimeout(() => api.get('/medicines', { params: { q } }).then((r) => setFound(r.data.data.data)).catch(() => setFound([])), 300);
    return () => clearTimeout(t);
  }, [q]);
  const add = (m) => { if (!items.some((i) => i.medicine.id === m.id)) setItems([...items, { medicine: m, dose: '', frequency: '', duration: '', quantity: 1 }]); setQ(''); };
  const upd = (idx, k, v) => setItems(items.map((it, i) => (i === idx ? { ...it, [k]: v } : it)));
  const valid = items.length > 0 && items.every((i) => i.dose && i.frequency && i.duration && i.quantity > 0);
  const submit = async () => {
    setBusy(true);
    try {
      const body = { appointmentId, notes: notes || undefined, advice: advice || undefined, items: items.map(({ medicine, quantity, ...r }) => ({ ...r, medicineId: medicine.id, quantity: Number(quantity) })) };
      const r = rxId ? await api.put(`/prescriptions/${rxId}`, (({ appointmentId: _a, ...b }) => b)(body)) : await api.post('/prescriptions', body);
      toast(rxId ? 'Prescription updated' : 'Prescription created'); nav(`/prescriptions/${rxId || r.data.data.id}`);
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4"><h1 className="text-xl font-semibold text-navy-900">New prescription</h1>
      <div className="card space-y-2"><input className="input" placeholder="Search medicine to add…" value={q} onChange={(e) => setQ(e.target.value)} />
        {found.map((m) => <button key={m.id} className="block w-full rounded border px-3 py-1 text-left text-sm hover:bg-slate-50" onClick={() => add(m)}>{m.name} <span className="text-slate-500">({m.category})</span></button>)}</div>
      {items.map((it, i) => (
        <div key={it.medicine.id} className="card grid grid-cols-2 gap-2 md:grid-cols-5">
          <div className="col-span-2 text-sm font-medium md:col-span-1">{it.medicine.name}</div>
          <input className="input" placeholder="Dose" value={it.dose} onChange={(e) => upd(i, 'dose', e.target.value)} />
          <input className="input" placeholder="Frequency" value={it.frequency} onChange={(e) => upd(i, 'frequency', e.target.value)} />
          <input className="input" placeholder="Duration" value={it.duration} onChange={(e) => upd(i, 'duration', e.target.value)} />
          <div className="flex gap-1"><input className="input" type="number" min="1" value={it.quantity} onChange={(e) => upd(i, 'quantity', e.target.value)} />
            <button className="btn-danger" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button></div>
        </div>))}
      <textarea className="input" rows="2" placeholder="Advice" value={advice} onChange={(e) => setAdvice(e.target.value)} />
      <textarea className="input" rows="2" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button className="btn-primary" disabled={!valid || busy} onClick={submit}>{busy ? 'Saving…' : rxId ? 'Save changes' : 'Create prescription'}</button>
    </div>);
}
