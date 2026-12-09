import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import api, { errMsg } from '../../api/client.js';
import { Spinner, EmptyState, ErrorState, Pagination } from '../../components/common/UI.jsx';

export default function Prescriptions() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState('');
  const [meta, setMeta] = useState(null); const [page, setPage] = useState(1);
  useEffect(() => { api.get('/prescriptions', { params: { page } }).then((r) => { setRows(r.data.data); setMeta(r.data.meta); }).catch((e) => setErr(errMsg(e))); }, [page]);
  if (err) return <ErrorState text={err} />;
  if (!rows) return <Spinner />;
  return (
    <div className="space-y-3"><h1 className="text-xl font-semibold text-navy-900">Prescriptions</h1>
      {rows.length === 0 ? <EmptyState text="No prescriptions yet" /> : rows.map((p) => (
        <Link key={p.id} to={`/prescriptions/${p.id}`} className="card block hover:border-brand-500">
          <div className="font-medium">{p.patient.user.name} · {p.doctor.user.name}</div>
          <div className="text-sm text-slate-500">{format(new Date(p.createdAt), 'dd MMM yyyy')} · {p.items.length} medicine(s)</div></Link>))}
      {meta && meta.total > meta.pageSize && <Pagination page={meta.page} total={meta.total} pageSize={meta.pageSize} onChange={setPage} />}
    </div>);
}
