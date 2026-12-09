import { useEffect, useState, useCallback } from 'react';
import api, { errMsg } from '../../api/client.js';
import { downloadCsv } from '../../utils/csv.js';
import DoctorEditor from './DoctorEditor.jsx';
import { Spinner, EmptyState, ErrorState, Pagination, useToast } from '../../components/common/UI.jsx';

const blank = { name: '', email: '', phone: '', password: '', specialization: '', qualifications: '', experienceYears: '', consultationFee: '' };
export default function Users() {
  const toast = useToast(); const [role, setRole] = useState(''); const [q, setQ] = useState(''); const [page, setPage] = useState(1);
  const [res, setRes] = useState(null); const [err, setErr] = useState(''); const [show, setShow] = useState(false); const [form, setForm] = useState(blank); const [editing, setEditing] = useState(null);
  const load = useCallback(() => { setErr(''); api.get('/admin/users', { params: { role: role || undefined, q: q || undefined, page } }).then((r) => setRes(r.data.data)).catch((e) => setErr(errMsg(e))); }, [role, q, page]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  const toggle = async (u) => { try { await api.patch(`/admin/users/${u.id}/active`, { isActive: !u.isActive }); toast('Updated'); load(); } catch (e) { toast(errMsg(e), 'error'); } };
  const create = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/doctors', { ...form, experienceYears: Number(form.experienceYears), consultationFee: Number(form.consultationFee) }); toast('Doctor created'); setForm(blank); setShow(false); load(); }
    catch (er) { toast(errMsg(er), 'error'); }
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-xl font-semibold text-navy-900">Users</h1>
        <div className="flex gap-2"><button className="btn-outline" onClick={() => res && downloadCsv('users.csv', res.data.map(({ id, ...r }) => r))}>Export CSV</button><button className="btn-primary" onClick={() => setShow(!show)}>Add doctor</button></div></div>
      {show && <form onSubmit={create} className="card grid grid-cols-2 gap-2 md:grid-cols-4">
        {[['name', 'Name'], ['email', 'Email', 'email'], ['phone', 'Phone (10 digits)'], ['password', 'Temp password', 'password'], ['specialization', 'Specialization'], ['qualifications', 'Qualifications'], ['experienceYears', 'Experience (yrs)', 'number'], ['consultationFee', 'Fee ₹', 'number']].map(([k, l, t]) => (
          <input key={k} required className="input" type={t || 'text'} placeholder={l} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />))}
        <button className="btn-primary">Create doctor</button></form>}
      <div className="flex gap-2"><input className="input" placeholder="Search name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input w-40" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">All roles</option>{['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN'].map((r) => <option key={r}>{r}</option>)}</select></div>
      {err ? <ErrorState text={err} onRetry={load} /> : !res ? <Spinner /> : res.data.length === 0 ? <EmptyState text="No users" /> : <>
        {res.data.map((u) => (<div key={u.id} className="card flex flex-wrap items-center justify-between gap-2"><div><div className="font-medium">{u.name} <span className="text-xs text-slate-500">{u.role}</span></div><div className="text-sm text-slate-500">{u.email} · {u.phone}</div></div>
          <div className="flex gap-2">{u.doctor && <button className="btn-outline" onClick={() => setEditing(editing === u.doctor.id ? null : u.doctor.id)}>Edit / hours</button>}<button className={u.isActive ? 'btn-danger' : 'btn-outline'} onClick={() => toggle(u)}>{u.isActive ? 'Deactivate' : 'Activate'}</button></div>
          {u.doctor && editing === u.doctor.id && <DoctorEditor doctorId={u.doctor.id} onClose={() => { setEditing(null); load(); }} />}</div>))}
        <Pagination page={res.page} total={res.total} pageSize={res.pageSize} onChange={setPage} /></>}
    </div>);
}
