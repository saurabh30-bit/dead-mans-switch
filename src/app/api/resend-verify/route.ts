import { NextResponse } from 'next/server';

/**
 * Email verification resend is now handled by Firebase Auth's built-in
 * sendEmailVerification() on the client side (in AuthContext.tsx).
 * This endpoint is kept for API compatibility.
 */
export async function POST(request: Request) {
  return NextResponse.json({ 
    success: true, 
    message: 'Email verification is handled by Firebase Auth. Use the RESEND VERIFICATION button on the dashboard which calls Firebase directly.' 
  });
}
