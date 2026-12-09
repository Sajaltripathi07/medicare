import { useState } from 'react';
import api, { errMsg } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Field, useToast } from '../../components/common/UI.jsx';

export default function Profile() {
  const { user } = useAuth(); const toast = useToast();
  const [p, setP] = useState({ name: user.name, phone: user.phone, address: user.patient?.address || '', age: user.patient?.age ?? '', gender: user.patient?.gender || '', bloodGroup: user.patient?.bloodGroup || '', allergies: user.patient?.allergies || '', emergencyContact: user.patient?.emergencyContact || '' });
  const [d, setD] = useState(user.doctor ? { bio: user.doctor.bio || '', timings: user.doctor.timings || '', specialization: user.doctor.specialization, consultationFee: Number(user.doctor.consultationFee) } : null);
  const saveDoctor = async (e) => { e.preventDefault(); try { await api.patch('/doctors/me', { ...d, consultationFee: Number(d.consultationFee) }); toast('Doctor profile updated'); } catch (er) { toast(errMsg(er), 'error'); } };
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const saveProfile = async (e) => {
    e.preventDefault();
    try { await api.patch('/users/me', { name: p.name, phone: p.phone, ...(user.role === 'PATIENT' && { address: p.address, gender: p.gender, bloodGroup: p.bloodGroup, allergies: p.allergies, emergencyContact: p.emergencyContact, ...(p.age !== '' && { age: Number(p.age) }) }) }); toast('Profile updated (refresh to see it everywhere)'); } catch (er) { toast(errMsg(er), 'error'); }
  };
  const savePw = async (e) => {
    e.preventDefault();
    try { await api.post('/users/me/password', pw); toast('Password changed'); setPw({ currentPassword: '', newPassword: '' }); } catch (er) { toast(errMsg(er), 'error'); }
  };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <form onSubmit={saveProfile} className="card space-y-3"><h1 className="font-semibold text-navy-900">Profile</h1>
        <Field label="Email"><input className="input bg-slate-100" value={user.email} disabled /></Field>
        <Field label="Name"><input className="input" required minLength={2} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
        <Field label="Phone"><input className="input" required pattern="[6-9][0-9]{9}" title="10-digit Indian mobile number" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} /></Field>
        {user.role === 'PATIENT' && <Field label="Address"><textarea className="input" rows="2" maxLength={300} value={p.address} onChange={(e) => setP({ ...p, address: e.target.value })} /></Field>}
        {user.role === 'PATIENT' && <div className="grid grid-cols-2 gap-2">
          {[['age', 'Age', 'number'], ['gender', 'Gender'], ['bloodGroup', 'Blood group'], ['emergencyContact', 'Emergency contact'], ['allergies', 'Allergies']].map(([k, l, t]) => (
            <Field key={k} label={l}><input className="input" type={t || 'text'} min={t ? 0 : undefined} max={t ? 130 : undefined} value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} /></Field>))}</div>}
        <button className="btn-primary">Save</button></form>
      {d && <form onSubmit={saveDoctor} className="card space-y-3 md:col-span-2"><h2 className="font-semibold text-navy-900">Doctor details</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Specialization"><input className="input" required minLength={2} value={d.specialization} onChange={(e) => setD({ ...d, specialization: e.target.value })} /></Field>
          <Field label="Consultation fee (₹)"><input className="input" type="number" min="1" step="0.01" required value={d.consultationFee} onChange={(e) => setD({ ...d, consultationFee: e.target.value })} /></Field>
          <Field label="Timings (display text)"><input className="input" value={d.timings} onChange={(e) => setD({ ...d, timings: e.target.value })} /></Field>
          <Field label="Bio"><textarea className="input" rows="2" value={d.bio} onChange={(e) => setD({ ...d, bio: e.target.value })} /></Field></div>
        <p className="text-xs text-slate-500">Bookable hours are managed by an admin.</p><button className="btn-primary">Save doctor details</button></form>}
      <form onSubmit={savePw} className="card space-y-3"><h2 className="font-semibold text-navy-900">Change password</h2>
        <Field label="Current password"><input className="input" type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
        <Field label="New password (min 6)"><input className="input" type="password" required minLength={6} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
        <button className="btn-primary">Change password</button></form>
    </div>);
}
