import { NextResponse } from 'next/server';

/**
 * Email verification is now handled entirely by Firebase Auth's built-in
 * sendEmailVerification() system. This route is kept for backwards
 * compatibility — it redirects users to the dashboard.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');

  // Firebase Auth handles verification via its own link.
  // If someone hits this old endpoint, show them a helpful page.
  return new NextResponse(
    `<!DOCTYPE html><html><head><title>Email Verification — Dead Man's Switch</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;700&display=swap" rel="stylesheet">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { background: #0a0a0a; color: #fff; font-family: 'Oswald', sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }
      .container { text-align: center; border: 1px solid #4ade8033; padding: 50px 40px; border-radius: 8px; background: rgba(20,20,20,0.9); max-width: 500px; width: 100%; }
      .icon { font-size: 64px; color: #4ade80; margin-bottom: 20px; }
      h1 { color: #4ade80; font-size: 28px; letter-spacing: 2px; margin-bottom: 15px; }
      p { color: #999; font-size: 16px; line-height: 1.6; font-family: sans-serif; margin-bottom: 30px; }
      a { display: inline-block; color: #666; text-decoration: none; padding: 10px 20px; border: 1px solid #333; border-radius: 4px; font-family: 'Oswald', sans-serif; letter-spacing: 1px; transition: all 0.3s; }
      a:hover { color: #fff; border-color: #666; }
    </style></head>
    <body><div class="container">
      <div class="icon">✓</div>
      <h1>EMAIL VERIFICATION</h1>
      <p>Email verification is handled by Firebase. Check your inbox for an email from <strong>noreply@dead-mans-switch-xyz.firebaseapp.com</strong> and click the verification link.</p>
      <p>Once verified, log out and log back in to refresh your status.</p>
      <a href="/">RETURN TO DEAD MAN'S SWITCH</a>
    </div></body></html>`,
    { headers: { 'Content-Type': 'text/html' } }
  );
}
