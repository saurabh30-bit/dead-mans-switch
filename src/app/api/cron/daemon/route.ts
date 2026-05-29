import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { sendEncryptedDispatch, sendReminderNotification } from '@/lib/email';
import { logActivity } from '@/lib/activityLog';

export async function GET(request: Request) {
  try {
    const usersSnapshot = await adminDb.collection('users').where('status', '==', 'ARMED').get();
    
    if (usersSnapshot.empty) {
      return NextResponse.json({ message: 'No armed users' });
    }

    const now = new Date();
    let triggeredCount = 0;
    let finalPreviewUrl = null;

    for (const doc of usersSnapshot.docs) {
      const email = doc.id;
      const data = doc.data();
      
      const lastHeartbeat = new Date(data.lastHeartbeat);
      const intervalDays = data.intervalDays || 90;

      const diffTime = now.getTime() - lastHeartbeat.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      const daysLeft = intervalDays - diffDays;

      if (daysLeft <= 0) {
        // TIME IS UP!
        await doc.ref.update({
          status: 'TRIGGERED',
          triggeredAt: now.toISOString(),
          updatedAt: now.toISOString()
        });
        
        console.log(`\n======================================================`);
        console.log(`[DAEMON EXECUTED] Protocol triggered for User: ${email}`);
        console.log(`[DAEMON] Time elapsed: ${diffDays.toFixed(1)} days`);
        
        const finalMessage = data.finalMessage || null;
        const protocols = data.protocols || [];
        
        for (const protocol of protocols) {
          if (protocol.type === 'EMAIL_DISPATCH') {
             const previewUrl = await sendEncryptedDispatch(protocol.target, email, finalMessage);
             if (previewUrl) finalPreviewUrl = previewUrl;
          } else if (protocol.type === 'CLOUD_PURGE') {
             console.log(`[DAEMON] Triggering ACTUAL CLOUD_PURGE for target: ${protocol.target}`);
             try {
               const isGist = protocol.target.length === 32;
               const url = isGist 
                  ? `https://api.github.com/gists/${protocol.target}` 
                  : `https://api.github.com/repos/${protocol.target}`;
               const res = await fetch(url, {
                  method: 'DELETE',
                  headers: {
                    'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
                    'Accept': 'application/vnd.github.v3+json',
                    'X-GitHub-Api-Version': '2022-11-28'
                  }
               });
               if (res.ok) console.log(`[DAEMON] SUCCESS: ${protocol.target} has been obliterated.`);
               else console.error(`[DAEMON] FAILED to delete ${protocol.target}:`, await res.text());
             } catch (e) {
               console.error('[DAEMON] Purge Error:', e);
             }
          } else if (protocol.type === 'CREDENTIAL_SCRAMBLE') {
             console.log(`[DAEMON] Triggering ACTUAL WEBHOOK POST to target: ${protocol.target}`);
             try {
               const res = await fetch(protocol.target, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    event: "DEAD_MANS_SWITCH_TRIGGERED",
                    user: email,
                    timestamp: new Date().toISOString(),
                    action: "CREDENTIAL_SCRAMBLE",
                    finalMessage: finalMessage,
                    message: "The primary user has failed to provide a heartbeat. Initiate secondary protocol sequences immediately."
                  })
               });
               if (res.ok) console.log(`[DAEMON] SUCCESS: Webhook payload delivered to ${protocol.target}`);
               else console.error(`[DAEMON] FAILED webhook:`, await res.text());
             } catch (e) {
               console.error('[DAEMON] Webhook Error:', e);
             }
          }
        }
        
        logActivity(email, 'DAEMON_TRIGGERED', `Protocols executed after ${diffDays.toFixed(1)} days of inactivity`).catch(console.error);
        triggeredCount++;
        
      } else {
        // Check reminder thresholds
        const userReminderDays = data.reminderDays || [30, 7, 1];
        const daysLeftFloored = Math.floor(daysLeft);
        
        if (userReminderDays.includes(daysLeftFloored)) {
          const lastWarning = data.lastWarning;
          if (lastWarning !== daysLeftFloored) {
            await sendReminderNotification(email, daysLeftFloored);
            await doc.ref.update({
              lastWarning: daysLeftFloored,
              updatedAt: now.toISOString()
            });
            logActivity(email, 'REMINDER_SENT', `${daysLeftFloored}-day reminder dispatched`).catch(console.error);
          }
        }
      }
    }

    return NextResponse.json({ message: 'Daemon executed successfully', triggeredCount, previewUrl: finalPreviewUrl });
  } catch (error) {
    console.error('Daemon Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
