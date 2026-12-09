import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { errMsg } from '../../api/client.js';
import { Field, useToast } from '../../components/common/UI.jsx';

const schema = z.object({
  name: z.string().trim().min(2, 'Name is required'), email: z.string().trim().email('Enter a valid email'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'), password: z.string().min(6, 'At least 6 characters'),
});
export default function Register() {
  const { register: signUp } = useAuth(); const nav = useNavigate(); const toast = useToast();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const onSubmit = async (v) => { try { await signUp(v); toast('Account created'); nav('/'); } catch (e) { toast(errMsg(e), 'error'); } };
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={handleSubmit(onSubmit)} className="card w-full max-w-sm space-y-4">
        <h1 className="text-xl font-semibold text-navy-900">Create patient account</h1>
        {[['name', 'Full name', 'text'], ['email', 'Email', 'email'], ['phone', 'Phone (10 digits)', 'tel'], ['password', 'Password', 'password']].map(([k, l, t]) => (
          <Field key={k} label={l} error={errors[k]?.message}><input className="input" type={t} {...register(k)} /></Field>))}
        <button className="btn-primary w-full" disabled={isSubmitting}>Register</button>
        <p className="text-center text-sm">Have an account? <Link className="text-brand-600 underline" to="/login">Sign in</Link></p>
      </form>
    </div>);
}
