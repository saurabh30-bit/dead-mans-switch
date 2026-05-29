import { NextResponse } from 'next/server';
import { db, doc, getDoc, updateDoc } from '@/lib/firebase';
import { sendVerificationEmail } from '@/lib/email';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    const docRef = doc(db, 'users', email);
    const document = await getDoc(docRef);

    if (!document.exists()) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    const user = document.data()!;

    if (user.emailVerified) return NextResponse.json({ error: 'Email already verified' }, { status: 400 });

    const verificationToken = crypto.randomBytes(32).toString('hex');
    await updateDoc(docRef, {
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
