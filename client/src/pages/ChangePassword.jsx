import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, KeyRound } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PasswordChecklist, PasswordField } from '../components/PasswordField';
import { Alert, Button, Card, CardTitle, PageHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/FeedbackContext';
import { isStrongPassword } from '../utils/password';

const empty = { currentPassword: '', newPassword: '', confirm: '' };

export default function ChangePassword() {
  const { user, setSession } = useAuth();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  function update(event) {
    setDone(false);
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setDone(false);

    if (!isStrongPassword(form.newPassword)) {
      setError('Your new password does not meet all the requirements listed below it yet.');
      return;
    }
    if (form.newPassword !== form.confirm) {
      setError('The two new passwords do not match.');
      return;
    }
    if (form.newPassword === form.currentPassword) {
      setError('Your new password must be different from the current one.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      // The server cancels every old login and sends a new token for this browser.
      setSession(response.data.token, response.data.user);
      setForm(empty);
      setDone(true);
      toast.success('Password changed.');
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not change your password.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader title="Change password" subtitle={`Signed in as ${user?.email}`} />

      <div className="max-w-lg">
        <Card>
          <CardTitle icon={KeyRound} hint="You will stay logged in here. Every other device is logged out.">
            Choose a new password
          </CardTitle>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {error && <Alert>{error}</Alert>}
            {done && (
              <div role="status" className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CircleCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                <span>Your password has been changed. Use the new one next time you log in.</span>
              </div>
            )}

            <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" value={form.currentPassword} onChange={update} required />
            <PasswordField label="New password" name="newPassword" autoComplete="new-password" value={form.newPassword} onChange={update} maxLength={72} required />
            <PasswordChecklist password={form.newPassword} />
            <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={update} maxLength={72} required />

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" variant="glow" disabled={submitting}>
                {submitting ? 'Saving...' : 'Change password'}
              </Button>
              <Link to="/dashboard" className="text-sm font-semibold text-slate-600 transition hover:text-slate-900">Back to dashboard</Link>
            </div>
          </form>
        </Card>

        <p className="mt-4 text-sm text-slate-500">
          Forgot your current password? Log out and use <span className="font-medium text-slate-700">Forgot password</span> on the login page.
        </p>
      </div>
    </>
  );
}
