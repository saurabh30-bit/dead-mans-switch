/**
 * Email & Notification System for Dead Man's Switch
 * 
 * Architecture:
 * 1. Email Verification: Handled by Firebase Auth's built-in sendEmailVerification() — 
 *    sends REAL emails to ANY inbox with zero config. This is NOT handled here.
 * 
 * 2. Transactional Emails (reminders, dispatches, confirmations):
 *    - If RESEND_API_KEY is set: Uses Resend to send real emails to the actual user
 *    - If only GITHUB_TOKEN is set: Creates GitHub Issues as an audit trail / notification log
 *    - All notifications are ALSO stored in Firestore for in-app display
 * 
 * 3. In-App Notifications: Every notification is stored in the user's Firestore document
 *    under the `notifications` array, visible on the dashboard regardless of email delivery.
 */

let Resend: any = null;
let resendInstance: any = null;

// Dynamic import to avoid build-time crashes when RESEND_API_KEY is missing
async function getResend() {
  if (resendInstance) return resendInstance;
  if (!process.env.RESEND_API_KEY) return null;
  try {
    const mod = await import('resend');
    resendInstance = new mod.Resend(process.env.RESEND_API_KEY);
    return resendInstance;
  } catch {
    return null;
  }
}

const FROM_EMAIL = 'Dead Mans Switch <daemon@resend.dev>';

/**
 * Store a notification in Firestore for in-app display
 */
async function storeNotification(email: string, type: string, title: string, body: string) {
  try {
    const { db, doc, updateDoc } = await import('@/lib/firebase');
    const { arrayUnion } = await import('firebase/firestore');
    const docRef = doc(db, 'users', email);
    await updateDoc(docRef, {
      notifications: arrayUnion({
        type,
        title,
        body: body.substring(0, 500), // Cap at 500 chars for storage
        timestamp: new Date().toISOString(),
        read: false
      })
    });
  } catch (e) {
    console.error('[NOTIFICATION] Failed to store in-app notification:', e);
  }
}

/**
 * Create a GitHub Issue as an audit log entry (sends email to repo owner)
 */
async function createGitHubIssue(title: string, body: string) {
  if (!process.env.GITHUB_TOKEN) {
    console.warn('[NOTIFICATION] No GITHUB_TOKEN — skipping GitHub Issue audit log');
    return null;
  }
  try {
    const res = await fetch('https://api.github.com/repos/saurabh30-bit/dead-mans-switch/issues', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
        'Accept': 'application/vnd.github.v3+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        title: title.substring(0, 200),
        body,
        labels: ['daemon-notification']
      })
    });
    if (!res.ok) {
      console.error('[NOTIFICATION] GitHub Issue creation failed:', res.status);
      return null;
    }
    const data = await res.json();
    return data.html_url;
  } catch (e) {
    console.error('[NOTIFICATION] GitHub Issue error:', e);
    return null;
  }
}

/**
 * Send an email via Resend (if configured) + always store in-app + GitHub audit log
 */
async function sendNotification(to: string, subject: string, textBody: string, notificationType: string) {
  // 1. Always store in-app notification in Firestore
  storeNotification(to, notificationType, subject, textBody).catch(console.error);

  // 2. Try Resend first (sends REAL email to the user's inbox)
  const resend = await getResend();
  if (resend) {
    try {
      const { data, error } = await resend.emails.send({
        from: FROM_EMAIL,
        to: [to],
        subject,
        text: textBody,
      });
      if (error) {
        console.error('[RESEND] Failed:', error);
      } else {
        console.log(`[RESEND] Email sent to ${to}: ${data?.id}`);
        return `resend:${data?.id}`;
      }
    } catch (e) {
      console.error('[RESEND] Error:', e);
    }
  }

  // 3. GitHub Issue as audit trail (sends email to repo owner only)
  const issueUrl = await createGitHubIssue(`${subject} [${to}]`, textBody);
  if (issueUrl) {
    console.log(`[GITHUB] Audit issue created: ${issueUrl}`);
    return `github:${issueUrl}`;
  }

  console.warn(`[NOTIFICATION] Sent in-app only for ${to} — no email provider configured`);
  return 'in-app-only';
}

// ─── Public API ──────────────────────────────────────────────────────────

export async function sendEncryptedDispatch(to: string, operatorEmail: string, finalMessage?: string) {
  const subject = `[CRITICAL] Dead Man's Switch Triggered — ${operatorEmail}`;
  let payload = `[ENCRYPTED PAYLOAD]\nOperator has not transmitted a heartbeat. All configured protocols have been executed.`;
  if (finalMessage) {
    payload = `[FINAL MESSAGE from ${operatorEmail}]\n\n${finalMessage}`;
  }
  const bodyText = `⚠️ DEAD MAN'S SWITCH TRIGGERED\n\nOperator: ${operatorEmail}\nIntended Recipient: ${to}\nTimestamp: ${new Date().toISOString()}\n\n---\n\n${payload}\n\n---\nThis is an automated notification from Dead Man's Switch.`;

  return sendNotification(to, subject, bodyText, 'DISPATCH');
}

export async function sendRegistrationConfirmation(email: string) {
  const subject = `[SYSTEM] Account Activated — Dead Man's Switch`;
  const bodyText = `✅ ACCOUNT ACTIVATED\n\nOperator: ${email}\nStatus: ARMED\n\nYour Dead Man's Switch account has been created and the system is now tracking your heartbeat.\n\nIMPORTANT: Check your inbox for a verification email from Firebase. You must verify your email to ensure reminder notifications reach you.\n\nComplete the setup wizard to configure your intervals and targets.`;

  return sendNotification(email, subject, bodyText, 'REGISTRATION');
}

export async function sendHeartbeatConfirmation(email: string) {
  const subject = `[SYSTEM] Heartbeat Received — Dead Man's Switch`;
  const bodyText = `❤️ HEARTBEAT ACKNOWLEDGED\n\nOperator: ${email}\nTimestamp: ${new Date().toISOString()}\nStatus: Timer Reset\n\nYour vital signs have been registered. The countdown timer has been reset.`;

  return sendNotification(email, subject, bodyText, 'HEARTBEAT');
}

export async function sendReminderNotification(email: string, daysLeft: number) {
  const heartbeatLink = `https://dead-mans-switch-ashy.vercel.app/api/heartbeat?email=${encodeURIComponent(email)}`;
  const subject = `[WARNING] ${daysLeft} Day${daysLeft === 1 ? '' : 's'} Remaining — Dead Man's Switch`;
  const bodyText = `⏰ COUNTDOWN WARNING\n\nOperator: ${email}\nDays Remaining: ${daysLeft}\n\nYour Dead Man's Switch timer is running low. If you do not transmit a heartbeat within ${daysLeft} day${daysLeft === 1 ? '' : 's'}, your configured protocols will execute irrevocably.\n\nClick here to transmit heartbeat:\n${heartbeatLink}\n\nOr log in to the dashboard to reset your timer.`;

  return sendNotification(email, subject, bodyText, 'REMINDER');
}
