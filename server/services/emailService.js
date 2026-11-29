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
  });
  return 'email';
}

module.exports = { sendPasswordResetEmail, smtpConfigured };
