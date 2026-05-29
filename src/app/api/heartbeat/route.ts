import { NextResponse } from 'next/server';
import { db, doc, getDoc, updateDoc } from '@/lib/firebase';
import { sendHeartbeatConfirmation } from '@/lib/email';
import { logActivity } from '@/lib/activityLog';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');
  if (!email) return NextResponse.json({ error: 'Email missing' }, { status: 400 });

  try {
    const docRef = doc(db, 'users', email);
    const document = await getDoc(docRef);
    
    if (!document.exists()) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    await updateDoc(docRef, {
      lastHeartbeat: new Date().toISOString(),
      status: 'ARMED',
      updatedAt: new Date().toISOString()
    });
    
    sendHeartbeatConfirmation(email).catch(console.error);
    logActivity(email, 'HEARTBEAT_RECEIVED', 'Heartbeat transmitted via GET link').catch(console.error);

    return new NextResponse(`
      <!DOCTYPE html>
      <html>
        <head><title>Heartbeat Confirmed</title>
          <style>body { background: #0a0a0a; color: #fff; font-family: monospace; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; } .container { text-align: center; border: 1px solid rgba(255,0,0,0.3); padding: 40px; border-radius: 8px; background: rgba(20,0,0,0.5); } h1 { color: #ff3333; }</style>
        </head>
        <body><div class="container"><h1>HEARTBEAT CONFIRMED</h1><p>Your vital signs have been registered.</p><p>The countdown has been reset.</p><a href="/" style="color: #666; text-decoration: none; margin-top: 20px; display: inline-block;">Return to Command Center</a></div></body>
      </html>`, { headers: { 'Content-Type': 'text/html' } });

  } catch (error) {
    console.error('Heartbeat GET Error:', error);
    return NextResponse.json({ error: 'DB Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) return NextResponse.json({ error: 'Email missing' }, { status: 400 });

    const docRef = doc(db, 'users', email);
    const document = await getDoc(docRef);

    if (!document.exists()) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    await updateDoc(docRef, {
      lastHeartbeat: new Date().toISOString(),
      status: 'ARMED',
      updatedAt: new Date().toISOString()
    });
    
    sendHeartbeatConfirmation(email).catch(console.error);
    logActivity(email, 'HEARTBEAT_RECEIVED', 'Heartbeat transmitted via dashboard').catch(console.error);

    return NextResponse.json({ success: true, message: 'Heartbeat registered' });
  } catch (error) {
    console.error('Heartbeat POST Error:', error);
    return NextResponse.json({ error: 'DB Error' }, { status: 500 });
  }
}
