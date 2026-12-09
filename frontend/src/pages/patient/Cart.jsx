import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../api/client.js';
import { useCart } from '../../context/CartContext.jsx';
import { EmptyState, useToast } from '../../components/common/UI.jsx';

export default function Cart() {
  const cart = useCart(); const nav = useNavigate(); const toast = useToast(); const [busy, setBusy] = useState(false);
  if (cart.items.length === 0) return <div><EmptyState text="Your cart is empty" /><div className="text-center"><Link className="btn-primary" to="/medicines">Browse medicines</Link></div></div>;
  const estimate = cart.items.reduce((s, i) => s + Number(i.medicine.price) * i.quantity, 0);
  const checkout = async () => {
    setBusy(true);
    try {
      await api.post('/orders', { prescriptionId: cart.prescriptionId || undefined, items: cart.items.map((i) => ({ medicineId: i.medicine.id, quantity: i.quantity })) });
      cart.clear(); toast('Order placed'); nav('/orders');
    } catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3"><h1 className="text-xl font-semibold text-navy-900">Cart</h1>
      {cart.items.map(({ medicine: m, quantity }) => (
        <div key={m.id} className="card flex items-center justify-between gap-2"><div><div className="font-medium">{m.name}</div><div className="text-sm text-slate-500">₹{Number(m.price)} each</div></div>
          <div className="flex items-center gap-2"><input className="input w-20" type="number" min="1" max={m.stock} value={quantity} onChange={(e) => cart.setQty(m.id, Number(e.target.value) || 1)} />
            <button className="btn-danger" onClick={() => cart.remove(m.id)}>Remove</button></div></div>))}
      <div className="card flex items-center justify-between"><span>Estimated total: <b>₹{estimate.toFixed(2)}</b> <em className="text-xs text-slate-500">(final price is confirmed by the server)</em></span>
        <button className="btn-primary" disabled={busy} onClick={checkout}>{busy ? 'Placing…' : 'Checkout'}</button></div>
    </div>);
}
