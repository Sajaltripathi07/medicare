import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/client.js';
import { useCart } from '../../context/CartContext.jsx';
import { Spinner, EmptyState, ErrorState, Pagination, useToast } from '../../components/common/UI.jsx';

export default function Medicines() {
  const cart = useCart(); const toast = useToast();
  const [q, setQ] = useState(''); const [category, setCategory] = useState(''); const [page, setPage] = useState(1); const [res, setRes] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    setRes(null); setErr('');
    const t = setTimeout(() => api.get('/medicines', { params: { q: q || undefined, category: category || undefined, page } }).then((r) => setRes(r.data.data)).catch((e) => setErr(errMsg(e))), 300);
    return () => clearTimeout(t);
  }, [q, category, page]);
  const expired = (m) => m.expiryDate.slice(0, 10) < new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-4"><h1 className="text-xl font-semibold text-navy-900">Medicines</h1>
      <div className="grid grid-cols-2 gap-2"><input className="input" placeholder="Search medicines" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <input className="input" placeholder="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} /></div>
      {err ? <ErrorState text={err} /> : !res ? <Spinner /> : res.data.length === 0 ? <EmptyState text="No medicines found" /> : (
        <><div className="grid gap-3 md:grid-cols-2">{res.data.map((m) => {
          const blocked = m.stock === 0 || expired(m);
          return (<div key={m.id} className="card flex items-center justify-between gap-2">
            <div><div className="font-medium">{m.name}</div><div className="text-sm text-slate-500">{m.category} · ₹{Number(m.price)}</div>
              {m.stock === 0 ? <div className="text-xs text-red-600">Out of stock</div> : m.stock < 10 ? <div className="text-xs text-amber-600">Low stock: {m.stock} left</div> : null}
              {expired(m) && <div className="text-xs text-red-600">Expired</div>}</div>
            <button className="btn-primary" disabled={blocked} onClick={() => { cart.add(m); toast('Added to cart'); }}>Add</button></div>);
        })}</div><Pagination page={res.page} total={res.total} pageSize={res.pageSize} onChange={setPage} /></>)}
    </div>);
}
