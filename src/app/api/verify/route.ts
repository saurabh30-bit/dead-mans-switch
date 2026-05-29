import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { logActivity } from '@/lib/activityLog';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');
  const token = searchParams.get('token');

  if (!email || !token) {
    return new NextResponse(renderPage('VERIFICATION FAILED', 'Missing email or token.', false), {
      headers: { 'Content-Type': 'text/html' }
    });
  }

  try {
    const docRef = adminDb.collection('users').doc(email);
    const doc = await docRef.get();

    if (!doc.exists) {
      return new NextResponse(renderPage('USER NOT FOUND', 'No account found for this email.', false), {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    const user = doc.data()!;

    if (user.emailVerified) {
      return new NextResponse(renderPage('ALREADY VERIFIED', 'Your email has already been verified. You can close this page.', true), {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    if (user.verificationToken !== token) {
      return new NextResponse(renderPage('INVALID TOKEN', 'The verification link is invalid or has expired.', false), {
        headers: { 'Content-Type': 'text/html' }
      });
    }

    // Mark email as verified
    await docRef.update({
      emailVerified: true,
      verificationToken: null,
      updatedAt: new Date().toISOString()
    });
    
    // Log the activity
    logActivity(email, 'EMAIL_VERIFIED', 'Email address verified successfully').catch(console.error);

    return new NextResponse(renderPage('EMAIL VERIFIED', 'Your email has been verified. Your Dead Man\'s Switch is now fully armed.', true), {
      headers: { 'Content-Type': 'text/html' }
    });

  } catch (error) {
    console.error('Verification error:', error);
    return new NextResponse(renderPage('SERVER ERROR', 'Something went wrong. Please try again.', false), {
      headers: { 'Content-Type': 'text/html' }
    });
  }
}

function renderPage(title: string, message: string, success: boolean): string {
  const color = success ? '#4ade80' : '#ff3333';
  const icon = success ? '✓' : '✕';
  return `<!DOCTYPE html>
<html>
<head>
  <title>${title} — Dead Man's Switch</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background: #0a0a0a; color: #fff; font-family: 'Oswald', sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }
    .container { text-align: center; border: 1px solid ${color}33; padding: 50px 40px; border-radius: 8px; background: rgba(20,20,20,0.9); max-width: 500px; width: 100%; }
    .icon { font-size: 64px; color: ${color}; margin-bottom: 20px; }
    h1 { color: ${color}; font-size: 28px; letter-spacing: 2px; margin-bottom: 15px; }
    p { color: #999; font-size: 16px; line-height: 1.6; font-family: sans-serif; margin-bottom: 30px; }
    a { display: inline-block; color: #666; text-decoration: none; padding: 10px 20px; border: 1px solid #333; border-radius: 4px; font-family: 'Oswald', sans-serif; letter-spacing: 1px; transition: all 0.3s; }
    a:hover { color: #fff; border-color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">${icon}</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="/">RETURN TO DEAD MAN'S SWITCH</a>
  </div>
</body>
</html>`;
}
