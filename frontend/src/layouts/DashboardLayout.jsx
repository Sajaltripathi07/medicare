import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, LayoutDashboard, Stethoscope, CalendarDays, Pill, FileText, ShoppingCart, Package, ClipboardList, FlaskConical, Boxes, Users, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

// Only pages that exist are listed; backend authorization is enforced separately.
const NAV = {
  PATIENT: [['/', 'Dashboard', LayoutDashboard], ['/doctors', 'Find Doctors', Stethoscope], ['/appointments', 'My Appointments', CalendarDays], ['/prescriptions', 'Prescriptions', FileText], ['/medicines', 'Medicines', Pill], ['/cart', 'Cart', ShoppingCart], ['/orders', 'My Orders', Package], ['/labs', 'Lab Tests', FlaskConical], ['/profile', 'Profile', User]],
  DOCTOR: [['/', 'Dashboard', LayoutDashboard], ['/queue', 'Appointments', ClipboardList], ['/prescriptions', 'Prescriptions', FileText], ['/labs', 'Lab Bookings', FlaskConical], ['/profile', 'Profile', User]],
  PHARMACIST: [['/', 'Dashboard', LayoutDashboard], ['/orders', 'Orders', Package], ['/inventory', 'Inventory', Boxes], ['/prescriptions', 'Prescriptions', FileText], ['/profile', 'Profile', User]],
  ADMIN: [['/', 'Dashboard', LayoutDashboard], ['/users', 'Users', Users], ['/all-appointments', 'Appointments', CalendarDays], ['/orders', 'Orders', Package], ['/inventory', 'Inventory', Boxes], ['/labs', 'Lab Bookings', FlaskConical], ['/prescriptions', 'Prescriptions', FileText], ['/profile', 'Profile', User]],
};
export default function DashboardLayout() {
  const { user, logout } = useAuth(); const nav = useNavigate(); const [open, setOpen] = useState(false);
  const links = (
    <nav className="space-y-1 p-3">{NAV[user.role].map(([to, label, Icon]) => (
      <NavLink key={to} to={to} end onClick={() => setOpen(false)}
        className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-white/15 text-white' : 'text-blue-100 hover:bg-white/10'}`}><Icon className="h-4 w-4" />{label}</NavLink>))}</nav>);
  return (
    <div className="flex min-h-screen">
      <aside className="hidden print:hidden w-60 bg-navy-900 md:block"><div className="p-4 text-lg font-semibold text-white">MediCare</div>{links}</aside>
      {open && <aside className="fixed inset-y-0 left-0 z-40 w-60 bg-navy-900 md:hidden"><div className="p-4 text-lg font-semibold text-white">MediCare</div>{links}</aside>}
      <div className="flex-1">
        <header className="print:hidden flex items-center justify-between border-b bg-white px-4 py-3">
          <button className="md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          <div className="ml-auto flex items-center gap-3 text-sm"><span>{user.name} <em className="text-xs text-slate-500">({user.role.toLowerCase()})</em></span>
            <button className="btn-outline" onClick={() => { logout(); nav('/login'); }}><LogOut className="h-4 w-4" />Logout</button></div>
        </header>
        <main className="mx-auto max-w-5xl p-4"><Outlet /></main>
      </div>
    </div>);
}
