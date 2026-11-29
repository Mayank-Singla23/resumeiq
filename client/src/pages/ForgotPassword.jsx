import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Alert, Button, TextField } from '../components/ui';
import api, { getErrorMessage } from '../api/client';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post('/auth/forgot-password', { email });
      setSentMessage(response.data.message);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not start the password reset.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email you signed up with and we will send you a link to choose a new password."
      footer={<>Remembered it? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Back to log in</Link></>}
    >
      {sentMessage ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <MailCheck className="text-emerald-600" size={24} />
          <p className="mt-3 text-sm font-semibold text-emerald-900">Check your email</p>
          <p className="mt-1 text-sm leading-relaxed text-emerald-800">{sentMessage}</p>
          <p className="mt-3 text-xs leading-relaxed text-emerald-800">
            Running the project locally without email set up? The link is printed in the backend terminal.
          </p>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <Alert>{error}</Alert>}
          <TextField label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <Button type="submit" variant="glow" className="w-full py-3" disabled={submitting}>{submitting ? 'Sending...' : 'Send reset link'}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
