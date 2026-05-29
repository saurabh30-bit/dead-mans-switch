import { NextResponse } from 'next/server';
import { sendEncryptedDispatch } from '@/lib/email';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, target } = body;

    if (!type || !target) {
      return NextResponse.json({ error: 'type and target required' }, { status: 400 });
    }

    if (type === 'EMAIL_DISPATCH') {
      // Use Resend to send a real email
      const emailId = await sendEncryptedDispatch(
        target, 
        'DRY_RUN_TEST', 
        'This is a DRY RUN test. If you received this email, the EMAIL_DISPATCH protocol is confirmed WORKING.'
      );

      if (emailId) {
        return NextResponse.json({ 
          success: true, 
          message: `EMAIL_DISPATCH verified. Test email dispatched via Resend.`,
          proof: `Resend returned ${emailId}`
        });
      }
      return NextResponse.json({ success: false, message: 'Failed to send test email' }, { status: 500 });

    } else if (type === 'CLOUD_PURGE') {
      // Create a test gist, then delete it, then verify it's gone
      const createRes = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${GITHUB_TOKEN}`, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: 'DRY RUN TEST — This gist will be deleted immediately',
          public: false,
          files: { 'test.txt': { content: 'This file was created by Dead Man\'s Switch DRY RUN at ' + new Date().toISOString() } }
        })
      });

      if (!createRes.ok) {
        return NextResponse.json({ success: false, message: 'Failed to create test gist' }, { status: 500 });
      }

      const testGist = await createRes.json();
      const testGistId = testGist.id;

      // Delete it
      const deleteRes = await fetch(`https://api.github.com/gists/${testGistId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${GITHUB_TOKEN}`, 'Accept': 'application/vnd.github.v3+json', 'X-GitHub-Api-Version': '2022-11-28' }
      });

      // Verify it's gone
      const verifyRes = await fetch(`https://api.github.com/gists/${testGistId}`, {
        headers: { 'Authorization': `Bearer ${GITHUB_TOKEN}`, 'Accept': 'application/vnd.github.v3+json' }
      });

      if (deleteRes.ok && verifyRes.status === 404) {
        return NextResponse.json({
          success: true,
          message: `CLOUD_PURGE verified. Test gist ${testGistId} was created, deleted, and confirmed destroyed.`,
          proof: `Gist ${testGistId} created at ${testGist.created_at}, deleted successfully, verified 404 Not Found.`
        });
      }
      return NextResponse.json({ success: false, message: 'Purge test failed — gist may still exist' }, { status: 500 });

    } else if (type === 'CREDENTIAL_SCRAMBLE') {
      // Actually POST to the webhook URL and return the response
      try {
        const webhookRes = await fetch(target, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'DRY_RUN_TEST',
            timestamp: new Date().toISOString(),
            message: 'This is a DRY RUN test from Dead Man\'s Switch. If you see this payload, the CREDENTIAL_SCRAMBLE webhook is confirmed WORKING.'
          })
        });

        return NextResponse.json({
          success: webhookRes.ok,
          message: `CREDENTIAL_SCRAMBLE webhook test: HTTP ${webhookRes.status} ${webhookRes.statusText}`,
          proof: `POST request sent to ${target} at ${new Date().toISOString()}. Response: ${webhookRes.status}`
        });
      } catch (e: any) {
        return NextResponse.json({ 
          success: false, 
          message: `Webhook POST failed: ${e.message}. Is the URL valid and reachable?` 
        }, { status: 500 });
      }

    } else {
      return NextResponse.json({ error: 'Unknown protocol type' }, { status: 400 });
    }
  } catch (error) {
    console.error('DRY RUN error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
