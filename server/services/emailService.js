/**
 * Sends the password reset link.
 *
 * If SMTP settings exist in server/.env, a real email is sent with Nodemailer.
 * If they do not (the default for local development), the link is printed in
 * the backend terminal instead, so the flow can still be demonstrated.
 *
 * The link is never returned to the browser. If it were, anyone could reset
 * anyone else's password just by typing their email address.
 */
// The user's name goes into an HTML email, so special characters are escaped.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendPasswordResetEmail({ to, name, link, minutes }) {
  if (!smtpConfigured()) {
    console.log('\n================ PASSWORD RESET (email is not configured) ================');
    console.log(`Account: ${to}`);
    console.log(`Link (valid for ${minutes} minutes):`);
    console.log(link);
    console.log('==========================================================================\n');
    return 'console';
  }

  const nodemailer = require('nodemailer');
  const port = Number(process.env.SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `ResumeIQ <${process.env.SMTP_USER}>`,
    to,
    subject: 'Reset your ResumeIQ password',
    text: `Hi ${name},\n\nUse this link to choose a new ResumeIQ password. It works once and expires in ${minutes} minutes.\n\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password has not changed.`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a">
      <h2 style="margin:0 0 16px;color:#1e3a8a">ResumeIQ</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Use the button below to choose a new password. The link works once and expires in ${minutes} minutes.</p>
      <p style="margin:24px 0"><a href="${link}" style="background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold;display:inline-block">Choose a new password</a></p>
      <p style="font-size:13px;color:#64748b">If the button does not work, copy this address into your browser:<br>${link}</p>
      <p style="font-size:13px;color:#64748b">If you did not ask for this, you can ignore this email. Your password has not changed.</p>
    </div>`,
  });
  return 'email';
}

module.exports = { sendPasswordResetEmail, smtpConfigured };
