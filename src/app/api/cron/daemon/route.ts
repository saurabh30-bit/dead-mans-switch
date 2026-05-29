import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { sendEncryptedDispatch, sendReminderNotification } from '@/lib/email';
import { logActivity } from '@/lib/activityLog';

export async function GET(request: Request) {
  try {
    const q = query(collection(db, 'users'), where('status', '==', 'ARMED'));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return NextResponse.json({ message: 'No armed users' });
    }

    const now = new Date();
    let triggeredCount = 0;
    let finalPreviewUrl = null;

    for (const document of querySnapshot.docs) {
      const email = document.id;
      const data = document.data();
      const docRef = doc(db, 'users', email);
      
      const lastHeartbeat = new Date(data.lastHeartbeat);
      const intervalDays = data.intervalDays || 90;

      const diffTime = now.getTime() - lastHeartbeat.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      const daysLeft = intervalDays - diffDays;

      if (daysLeft <= 0) {
        await updateDoc(docRef, {
          status: 'TRIGGERED',
          triggeredAt: now.toISOString(),
          updatedAt: now.toISOString()
        });
        
        console.log(`\n======================================================`);
        console.log(`[DAEMON EXECUTED] Protocol triggered for User: ${email}`);
        
        const finalMessage = data.finalMessage || null;
        const protocols = data.protocols || [];
        
        for (const protocol of protocols) {
          if (protocol.type === 'EMAIL_DISPATCH') {
             const previewUrl = await sendEncryptedDispatch(protocol.target, email, finalMessage);
             if (previewUrl) finalPreviewUrl = previewUrl;
          } else if (protocol.type === 'CLOUD_PURGE') {
             try {
               const isGist = protocol.target.length === 32;
               const url = isGist 
                  ? `https://api.github.com/gists/${protocol.target}` 
                  : `https://api.github.com/repos/${protocol.target}`;
               await fetch(url, {
                  method: 'DELETE',
                  headers: { 'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`, 'Accept': 'application/vnd.github.v3+json', 'X-GitHub-Api-Version': '2022-11-28' }
               });
             } catch (e) {}
          } else if (protocol.type === 'CREDENTIAL_SCRAMBLE') {
             try {
               await fetch(protocol.target, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ event: "DEAD_MANS_SWITCH_TRIGGERED", user: email, timestamp: new Date().toISOString(), action: "CREDENTIAL_SCRAMBLE", finalMessage: finalMessage })
               });
             } catch (e) {}
          }
        }
        
        logActivity(email, 'DAEMON_TRIGGERED', `Protocols executed after ${diffDays.toFixed(1)} days of inactivity`).catch(console.error);
        triggeredCount++;
      } else {
        const userReminderDays = data.reminderDays || [30, 7, 1];
        const daysLeftFloored = Math.floor(daysLeft);
        
        if (userReminderDays.includes(daysLeftFloored)) {
          const lastWarning = data.lastWarning;
          if (lastWarning !== daysLeftFloored) {
            await sendReminderNotification(email, daysLeftFloored);
            await updateDoc(docRef, { lastWarning: daysLeftFloored, updatedAt: now.toISOString() });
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
