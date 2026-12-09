import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Printer, ShoppingCart } from 'lucide-react';
import api, { errMsg } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { Spinner, ErrorState, useToast } from '../../components/common/UI.jsx';

export default function PrescriptionView() {
  const { id } = useParams(); const { user } = useAuth(); const cart = useCart(); const nav = useNavigate();
  const [p, setP] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.get(`/prescriptions/${id}`).then((r) => setP(r.data.data)).catch((e) => setErr(errMsg(e))); }, [id]);
  if (err) return <ErrorState text={err} />;
  if (!p) return <Spinner />;
  const orderAll = () => {
    cart.clear(); p.items.forEach((i) => i.medicine.isActive && i.medicine.stock > 0 && cart.add(i.medicine, i.quantity));
    cart.setPrescriptionId(p.id); nav('/cart');
  };
  return (
    <div className="space-y-4">
      <div className="flex gap-2 print:hidden"><button className="btn-outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / Save PDF</button>
        {user.role === 'PATIENT' && <button className="btn-primary" onClick={orderAll}><ShoppingCart className="h-4 w-4" />Order medicines</button>}
        {user.role === 'DOCTOR' && <Link className="btn-outline" to={`/prescriptions/${p.id}/edit`}>Edit prescription</Link>}</div>
      {user.role === 'DOCTOR' && <LabOrder appointmentId={p.appointmentId} />}
      <div className="card space-y-3">
        <div className="flex justify-between border-b pb-2"><div><div className="text-lg font-semibold text-navy-900">MediCare — Prescription</div><div className="text-sm">Dr. {p.doctor.user.name.replace(/^Dr\.?\s*/, '')}</div></div>
          <div className="text-right text-sm">{format(new Date(p.createdAt), 'dd MMM yyyy')}<br />Patient: {p.patient.user.name}</div></div>
        <table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th>Medicine</th><th>Dose</th><th>Frequency</th><th>Duration</th><th>Qty</th></tr></thead>
          <tbody>{p.items.map((i) => <tr key={i.id} className="border-b"><td className="py-1">{i.medicine.name}</td><td>{i.dose}</td><td>{i.frequency}</td><td>{i.duration}</td><td>{i.quantity}</td></tr>)}</tbody></table>
        {p.advice && <p className="text-sm"><b>Advice:</b> {p.advice}</p>}{p.notes && <p className="text-sm"><b>Notes:</b> {p.notes}</p>}
      </div>
    </div>);
}

function LabOrder({ appointmentId }) {
  const toast = useToast(); const [tests, setTests] = useState([]); const [t, setT] = useState(''); const [d, setD] = useState('');
  useEffect(() => { api.get('/lab-tests').then((r) => setTests(r.data.data)).catch(() => {}); }, []);
  const go = async () => { try { await api.post('/lab-bookings/order', { appointmentId, labTestId: t, bookingDate: d }); toast('Lab test ordered'); setT(''); } catch (e) { toast(errMsg(e), 'error'); } };
  return (<div className="card flex flex-wrap items-center gap-2 print:hidden"><span className="text-sm font-medium">Order lab test</span>
    <select className="input w-44" value={t} onChange={(e) => setT(e.target.value)}><option value="">Select test</option>{tests.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
    <input className="input w-40" type="date" min={new Date().toISOString().slice(0, 10)} value={d} onChange={(e) => setD(e.target.value)} />
    <button className="btn-primary" disabled={!t || !d} onClick={go}>Order</button></div>);
}
