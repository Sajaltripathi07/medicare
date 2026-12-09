import { createContext, useContext, useState } from 'react';
const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);
// In-memory cart (cleared on refresh). Prices shown are estimates; the server recomputes totals.
export function CartProvider({ children }) {
  const [items, setItems] = useState([]); const [prescriptionId, setPrescriptionId] = useState(null);
  const add = (medicine, qty = 1) => setItems((cur) => {
    const hit = cur.find((i) => i.medicine.id === medicine.id);
    return hit ? cur.map((i) => (i === hit ? { ...i, quantity: Math.min(i.quantity + qty, medicine.stock) } : i)) : [...cur, { medicine, quantity: Math.min(qty, medicine.stock) }];
  });
  const setQty = (id, q) => setItems((c) => c.map((i) => (i.medicine.id === id ? { ...i, quantity: Math.max(1, Math.min(q, i.medicine.stock)) } : i)));
  const remove = (id) => setItems((c) => c.filter((i) => i.medicine.id !== id));
  const clear = () => { setItems([]); setPrescriptionId(null); };
  return <Ctx.Provider value={{ items, add, setQty, remove, clear, prescriptionId, setPrescriptionId }}>{children}</Ctx.Provider>;
}
