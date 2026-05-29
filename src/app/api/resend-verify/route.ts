import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { sendVerificationEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 });
    }

    const docRef = adminDb.collection('users').doc(email);
    const doc = await docRef.get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const user = doc.data()!;

    if (user.emailVerified) {
      return NextResponse.json({ error: 'Email already verified' }, { status: 400 });
    }

    // Generate new token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    await docRef.update({
      verificationToken,
      updatedAt: new Date().toISOString()
    });

    const baseUrl = new URL(request.url).origin;
    await sendVerificationEmail(email, verificationToken, baseUrl);

    return NextResponse.json({ success: true, message: 'Verification email resent' });
  } catch (error) {
    console.error('Resend verification error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
