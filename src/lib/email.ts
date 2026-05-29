import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_fallback_key');
const FROM_EMAIL = 'Dead Mans Switch <daemon@resend.dev>'; // Using resend.dev for testing, user should verify a domain for production

/**
 * Send a real notification using Resend
 */
export async function sendEncryptedDispatch(to: string, operatorEmail: string, finalMessage?: string) {
  try {
    console.log(`[NOTIFICATION] Sending REAL dispatch to: ${to} on behalf of ${operatorEmail}`);

    let payload = `[ENCRYPTED PAYLOAD: 0x4819A...]\nDecryption Key: Contact the operator's estate.`;
    if (finalMessage) {
      payload = `[FINAL MESSAGE from ${operatorEmail}]\n\n${finalMessage}`;
    }

    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: `[CRITICAL] Dead Man's Switch Triggered — ${new Date().toISOString()}`,
      text: `⚠️ DEAD MAN'S SWITCH TRIGGERED\n\nOperator: ${operatorEmail}\nIntended Recipient: ${to}\nTimestamp: ${new Date().toISOString()}\n\n---\n\nThe operator has failed to transmit their heartbeat within the configured interval.\n\nThe Encrypted Dispatch protocol has been initiated.\n\n### Payload\n\n${payload}\n\n---\n\n*This is an automated notification from Dead Man's Switch. This message was dispatched by the Daemon Engine.*`,
    });

    if (error) {
      console.error(`[NOTIFICATION] FAILED to send dispatch via Resend:`, error);
      return null;
    }

    console.log(`[NOTIFICATION] SUCCESS — Dispatch sent via Resend: ${data?.id}`);
    return `Email ID: ${data?.id}`;

  } catch (e) {
    console.error("[NOTIFICATION] Error:", e);
    return null;
  }
}

export async function sendVerificationEmail(email: string, token: string, baseUrl: string) {
  console.log(`[NOTIFICATION] Sending Verification Email for: ${email}`);
  const verifyLink = `${baseUrl}/api/verify?email=${encodeURIComponent(email)}&token=${token}`;
  
  const { error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: [email],
    subject: `[SYSTEM] Verify Your Email — Dead Man's Switch`,
    text: `🔐 EMAIL VERIFICATION REQUIRED\n\nOperator: ${email}\n\nClick the link below to verify your email address and activate your Dead Man's Switch:\n\n${verifyLink}\n\n---\n*If you did not create this account, you can safely ignore this email.*`
  });
  
  if (error) console.error("Resend Verification Error:", error);
}

export async function sendRegistrationConfirmation(email: string) {
  console.log(`[NOTIFICATION] Sending Registration Confirmation for: ${email}`);
  await resend.emails.send({
    from: FROM_EMAIL,
    to: [email],
    subject: `[SYSTEM] Account Activated — Dead Man's Switch`,
    text: `✅ ACCOUNT ACTIVATED\n\nOperator: ${email}\nStatus: ARMED\n\nYour Dead Man's Switch account has been successfully created and the system is now tracking your heartbeat.\n\nMake sure to complete the setup wizard to fully configure your intervals and targets.\n\n---\n*This is an automated notification from Dead Man's Switch.*`
  });
}

export async function sendHeartbeatConfirmation(email: string) {
  console.log(`[NOTIFICATION] Sending Heartbeat Confirmation for: ${email}`);
  await resend.emails.send({
    from: FROM_EMAIL,
    to: [email],
    subject: `[SYSTEM] Heartbeat Received — Dead Man's Switch`,
    text: `❤️ HEARTBEAT ACKNOWLEDGED\n\nOperator: ${email}\nTimestamp: ${new Date().toISOString()}\nStatus: Timer Reset\n\nYour vital signs have been registered by the system. The countdown timer has been successfully reset. The Dead Man's Switch remains armed and standing by.\n\n---\n*This is an automated notification from Dead Man's Switch.*`
  });
}

export async function sendReminderNotification(email: string, daysLeft: number) {
  console.log(`[DAEMON] Sending ${daysLeft}-day reminder to ${email}`);
  const heartbeatLink = `https://dead-mans-switch-ashy.vercel.app/api/heartbeat?email=${encodeURIComponent(email)}`;
  
  await resend.emails.send({
    from: FROM_EMAIL,
    to: [email],
    subject: `[WARNING] ${daysLeft} Day${daysLeft === 1 ? '' : 's'} Remaining — Dead Man's Switch`,
    text: `⏰ COUNTDOWN WARNING\n\nOperator: ${email}\nDays Remaining: ${daysLeft}\n\nYour Dead Man's Switch timer is running low. If you do not transmit a heartbeat within ${daysLeft} day${daysLeft === 1 ? '' : 's'}, your configured protocols will execute irrevocably.\n\nClick here to transmit heartbeat:\n${heartbeatLink}\n\nOr log in to the dashboard to reset your timer.\n\n---\n*This is an automated reminder from Dead Man's Switch.*`
  });
}
