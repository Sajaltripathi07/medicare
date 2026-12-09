import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { errMsg } from '../../api/client.js';
import { Field, useToast } from '../../components/common/UI.jsx';

const schema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(1, 'Password required') });
export default function Login() {
  const { user, login } = useAuth(); const nav = useNavigate(); const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  if (user) return <Navigate to="/" replace />;
  const onSubmit = async (v) => { try { await login(v.email, v.password); nav('/'); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={handleSubmit(onSubmit)} className="card w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold text-navy-900">Sign in to MediCare</h1>
        <Field label="Email" error={errors.email?.message}><input className="input" type="email" {...register('email')} /></Field>
        <Field label="Password" error={errors.password?.message}><input className="input" type="password" {...register('password')} /></Field>
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
        <button type="button" className="block text-xs text-slate-500 underline" onClick={() => toast('Password reset is not implemented in this demo')}>Forgot password?</button>
        <p className="text-center text-sm">New patient? <Link className="text-brand-600 underline" to="/register">Register</Link></p>
        {import.meta.env.DEV && <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">Demo accounts (development only, change before any real deployment): priya@medicare.in / patient123</p>}
      </form>
    </div>);
}
