import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { PasswordChecklist, PasswordField } from '../components/PasswordField';
import { Alert, Button } from '../components/ui';
import api, { getErrorMessage } from '../api/client';
import { isStrongPassword } from '../utils/password';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
      await api.post('/auth/reset-password', { token, password: form.password });
      setDone(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not change the password.'));
    } finally {
      setSubmitting(false);
    }
  }

  const footer = <>Need a new link? <Link to="/forgot-password" className="font-semibold text-brand-700 hover:underline">Request one</Link></>;

  if (!token) {
    return (
      <AuthLayout title="Reset link missing" subtitle="Open the full link from your reset email, or request a new one." footer={footer}>
        <Alert>This page needs a reset link to work.</Alert>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password changed" subtitle="Use your new password the next time you log in." footer={null}>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <CircleCheck className="text-emerald-600" size={24} />
          <p className="mt-3 text-sm leading-relaxed text-emerald-900">
            Your password has been changed. Any device that was logged in with the old password has been logged out.
          </p>
          <Link to="/login" className="btn-glow mt-4 inline-flex rounded-xl px-4 py-2.5 text-sm font-semibold">
            Go to log in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="This link works once and expires 15 minutes after it was requested." footer={footer}>
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && <Alert>{error}</Alert>}
        <PasswordField label="New password" name="password" autoComplete="new-password" value={form.password} onChange={update} maxLength={72} required />
        <PasswordChecklist password={form.password} />
        <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} maxLength={72} required />
        <Button type="submit" variant="glow" className="w-full py-3" disabled={submitting}>{submitting ? 'Saving...' : 'Change password'}</Button>
      </form>
    </AuthLayout>
  );
}
