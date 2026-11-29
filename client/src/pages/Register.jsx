import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import { PasswordChecklist, PasswordField } from '../components/PasswordField';
import { Alert, Button, TextField } from '../components/ui';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { isStrongPassword } from '../utils/password';

export default function Register() {
  const { setSession, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!isStrongPassword(form.password)) {
      setError('Your password does not meet all the requirements listed below it yet.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
      });
      setSession(response.data.token, response.data.user);
      navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the account.'));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Your analyses are saved to your account so you can come back to them."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link></>}
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && <Alert>{error}</Alert>}
        <TextField label="Full name" name="name" autoComplete="name" value={form.name} onChange={update} minLength={2} maxLength={80} required />
        <TextField label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={update} required />
        <PasswordField label="Password" name="password" autoComplete="new-password" value={form.password} onChange={update} maxLength={72} required />
        <PasswordChecklist password={form.password} />
        <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} maxLength={72} required />
        <Button type="submit" variant="glow" className="w-full py-3" disabled={submitting}>{submitting ? 'Creating account...' : 'Create account'}</Button>
      </form>
    </AuthLayout>
  );
}
