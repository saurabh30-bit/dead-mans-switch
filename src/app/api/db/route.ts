import { NextResponse } from 'next/server';
import { db, doc, getDoc, setDoc } from '@/lib/firebase';
import { sendRegistrationConfirmation } from '@/lib/email';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

  try {
    const docRef = doc(db, 'users', email);
    const document = await getDoc(docRef);
    
    if (!document.exists()) {
      return NextResponse.json(null);
    }
    
    return NextResponse.json(document.data());
  } catch (error) {
    console.error('Firestore GET Error:', error);
    return NextResponse.json({ error: 'DB Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, data, action } = body;
    
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    const docRef = doc(db, 'users', email);

    if (action === 'register') {
      // Create initial user record with defaults
      const initialData = {
        email,
        lastHeartbeat: new Date().toISOString(),
        intervalDays: 90,
        status: 'ARMED',
        isSetupComplete: false,
        reminderDays: [30, 7, 1],
        notifications: [],
        activityLog: [
          { action: 'ACCOUNT_CREATED', details: 'Account registered via Firebase Auth', timestamp: new Date().toISOString() }
        ],
        protocols: [
          { id: 'default-email', type: 'EMAIL_DISPATCH', target: email }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await setDoc(docRef, initialData);

      // Send registration confirmation (in-app + GitHub audit + Resend if available)
      sendRegistrationConfirmation(email).catch(console.error);

      return NextResponse.json({ success: true, message: 'User record initialized.' });
    } else {
      // Normal update (merge)
      await setDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error('Firestore POST Error:', error);
    return NextResponse.json({ error: 'DB Error' }, { status: 500 });
  }
}
