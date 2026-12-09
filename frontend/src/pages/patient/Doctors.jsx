import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import { Spinner, EmptyState, ErrorState, Pagination } from '../../components/common/UI.jsx';

export default function Doctors() {
  const [f, setF] = useState({ q: '', symptom: '', specialization: '', minExperience: '', maxFee: '', minRating: '', available: '', sort: 'rating' });
  const [specs, setSpecs] = useState([]); const [page, setPage] = useState(1); const [res, setRes] = useState(null); const [err, setErr] = useState('');
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  useEffect(() => { api.get('/doctors/specializations').then((r) => setSpecs(r.data.data)).catch(() => {}); }, []);
  useEffect(() => {
    setRes(null); setErr('');
    const t = setTimeout(() => {
      const params = Object.fromEntries(Object.entries({ ...f, page }).filter(([, v]) => v !== ''));
      api.get('/doctors', { params }).then((r) => setRes(r.data.data)).catch((e) => setErr(errMsg(e)));
    }, 300);
    return () => clearTimeout(t);
  }, [f, page]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-navy-900">Find a doctor</h1>
      <div className="flex flex-wrap gap-2">{['', ...specs].map((s) => <button key={s} className={f.specialization === s ? 'btn-primary' : 'btn-outline'} onClick={() => { setF({ ...f, specialization: s }); setPage(1); }}>{s || 'All'}</button>)}</div>
      <div className="card grid grid-cols-2 gap-2 md:grid-cols-4">
        <input className="input" placeholder="Search name, specialization or symptom" value={f.q} onChange={set('q')} />
        <input className="input" placeholder="Symptom (e.g. chest pain)" value={f.symptom} onChange={set('symptom')} />
        <input className="input" placeholder="Specialization" value={f.specialization} onChange={set('specialization')} />
        <input className="input" type="number" min="0" placeholder="Max fee ₹" value={f.maxFee} onChange={set('maxFee')} />
        <select className="input" value={f.minExperience} onChange={set('minExperience')}><option value="">Any experience</option><option value="5">5+ yrs</option><option value="10">10+ yrs</option></select>
        <select className="input" value={f.minRating} onChange={set('minRating')}><option value="">Any rating</option><option value="4">4+ stars</option><option value="4.5">4.5+ stars</option></select>
        <select className="input" value={f.available} onChange={set('available')}><option value="">Any day</option><option value="today">Available today</option><option value="tomorrow">Available tomorrow</option></select>
        <select className="input" value={f.sort} onChange={set('sort')}><option value="rating">Sort: rating</option><option value="fee">Sort: fee</option><option value="experience">Sort: experience</option></select>
      </div>
      {err ? <ErrorState text={err} onRetry={() => setF({ ...f })} /> : !res ? <Spinner /> : res.data.length === 0 ? <EmptyState text="No doctors match your filters" /> : (
        <>
          <div className="grid gap-3 md:grid-cols-2">{res.data.map((d) => (
            <div key={d.id} className="card space-y-1">
              <div className="font-medium text-navy-900">{d.user.name}</div>
              <div className="text-sm text-brand-600">{d.specialization}</div>
              <div className="text-xs text-slate-500">{d.qualifications} · {d.experienceYears} yrs</div>
              <div className="flex items-center gap-3 text-sm"><span className="flex items-center gap-1"><Star className="h-4 w-4 text-amber-500" />{Number(d.rating).toFixed(1)}</span><span>₹{Number(d.consultationFee)}</span><span className="text-slate-500">{d.timings}</span></div>
              <div className="text-xs text-brand-600">Next slot: {d.nextSlot ? `${d.nextSlot.date} ${d.nextSlot.slotTime}` : 'none in next 7 days'}</div>
              <div className="flex gap-2 pt-2"><Link to={`/doctors/${d.id}`} className="btn-primary">Book Now</Link><Link to={`/doctors/${d.id}`} className="btn-outline">View Profile</Link></div>
            </div>))}</div>
          <Pagination page={res.page} total={res.total} pageSize={res.pageSize} onChange={setPage} />
        </>)}
    </div>);
}
