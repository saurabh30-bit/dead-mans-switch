import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { sendRegistrationConfirmation, sendVerificationEmail } from '@/lib/email';
import crypto from 'crypto';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

  try {
    const docRef = adminDb.collection('users').doc(email);
    const doc = await docRef.get();
    
    if (!doc.exists) {
      return NextResponse.json(null);
    }
    
    return NextResponse.json(doc.data());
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

    const docRef = adminDb.collection('users').doc(email);

    if (action === 'register') {
      // Create initial user record with defaults
      const verificationToken = crypto.randomBytes(32).toString('hex');
      const initialData = {
        email,
        lastHeartbeat: new Date().toISOString(),
        intervalDays: 90,
        status: 'ARMED',
        isSetupComplete: false,
        emailVerified: false,
        verificationToken,
        reminderDays: [30, 7, 1],
        activityLog: [
          { action: 'ACCOUNT_CREATED', details: 'Account registered via Firebase Auth', timestamp: new Date().toISOString() }
        ],
        protocols: [
          { id: 'default-email', type: 'EMAIL_DISPATCH', target: email }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await docRef.set(initialData);

      // Send verification email and registration confirmation via Resend
      const baseUrl = new URL(request.url).origin;
      sendVerificationEmail(email, verificationToken, baseUrl).catch(console.error);
      sendRegistrationConfirmation(email).catch(console.error);

      return NextResponse.json({ success: true, message: 'User record initialized.' });
    } else {
      // Normal update
      await docRef.set({
        ...data,
        updatedAt: new Date().toISOString()
      }, { merge: true }); // merge: true does a partial update
      
      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error('Firestore POST Error:', error);
    return NextResponse.json({ error: 'DB Error' }, { status: 500 });
  }
}
