/**
 * Checks the email settings in server/.env without going through the website.
 *
 *   npm run test:email                      only checks that Gmail accepts the login
 *   npm run test:email -- you@example.com   also sends a test email to that address
 */
require('dotenv').config({ quiet: true });
const nodemailer = require('nodemailer');

async function main() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  const recipient = process.argv[2];

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log('FAIL  SMTP_HOST, SMTP_USER and SMTP_PASS must all be set in server/.env');
    process.exit(1);
  }
  console.log(`Sending account: ${SMTP_USER}`);
  console.log(`Mail server:     ${SMTP_HOST}:${port}`);

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  try {
    await transporter.verify();
    console.log('PASS  Gmail accepted the login.');
  } catch (error) {
    console.log('FAIL  Gmail rejected the login.');
    if (/BadCredentials|Username and Password not accepted|535/.test(error.message)) {
      console.log('      The app password does not belong to the sending account shown above, or it has a typo,');
      console.log('      or it was deleted. Create a new app password while signed in to that exact account.');
    } else {
      console.log(`      ${String(error.message).split('\n')[0]}`);
    }
    process.exit(1);
  }

  if (!recipient) {
    console.log('To send a test email, run:  npm run test:email -- you@example.com');
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `ResumeIQ <${SMTP_USER}>`,
    to: recipient,
    subject: 'ResumeIQ test email',
    text: 'This is a test email from your ResumeIQ project. If you can read it, email sending works.',
  });
  console.log(`PASS  Test email sent to ${recipient}. Check the inbox and the spam folder.`);
}

main().catch((error) => {
  console.log(`FAIL  ${String(error.message).split('\n')[0]}`);
  process.exit(1);
});
