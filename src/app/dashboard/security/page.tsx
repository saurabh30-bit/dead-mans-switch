"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";

export default function SecurityPage() {
  const { user, loading, logOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <div style={{ color: 'white', padding: '140px 30px', fontFamily: 'var(--font-oswald)', fontSize: '24px', textAlign: 'center' }}>AUTHENTICATING SYSTEM...</div>;
  }

  return (
    <>
      <header className="nav">
        <Link href="/dashboard" className="font-display" style={{ fontSize: "20px" }}>
          DEAD MAN'S SWITCH
        </Link>
        <div style={{ display: "flex", gap: "var(--spacing-20)", alignItems: "center" }}>
          <Link href="/dashboard/security" className="nav-link" style={{ color: "var(--color-rebel-red)", fontSize: "12px" }}>TRUST & SECURITY</Link>
          <Link href="/dashboard/about" className="nav-link" style={{ color: "var(--color-ghost-gray)", fontSize: "12px" }}>ABOUT</Link>
          <button className="btn btn-ghost-light" style={{ marginLeft: "10px" }} onClick={logOut}>LOG OUT</button>
        </div>
      </header>

      <main style={{ padding: '120px 20px', minHeight: '100vh', display: 'flex', justifyContent: 'center' }}>
        <div className="card-dark-translucent" style={{ maxWidth: '800px', width: '100%', padding: '40px' }}>
          
          <h1 className="text-heading-lg" style={{ marginBottom: '10px' }}>TRUST & SECURITY</h1>
          <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '40px', fontSize: '18px' }}>
            We cannot read your data. We cannot stop the countdown. We hold zero keys.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', marginBottom: '15px' }}>Zero-Knowledge Architecture</h2>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6', marginBottom: '15px' }}>
                Your final messages, webhook payloads, and API targets are never stored in plaintext. They are encrypted in your browser using a cryptographic key derived from your master password before being transmitted to our servers.
              </p>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6' }}>
                The server only holds the encrypted ciphertext. Because we do not store your master password (only a one-way SHA-256 hash), it is mathematically impossible for us, our hosting provider, or any malicious actor to decrypt your data.
              </p>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', marginBottom: '15px' }}>Unstoppable Execution</h2>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6', marginBottom: '15px' }}>
                The Dead Man's Switch is not a human-mediated process. It is a strictly enforced cron job (the Daemon) that executes independently every single day.
              </p>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6' }}>
                When the Daemon wakes up, it evaluates your heartbeat interval against the current timestamp. If the timer has expired, the Daemon automatically triggers your protocols. No support ticket, no court order, and no admin intervention can abort the sequence once it begins.
              </p>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', marginBottom: '15px' }}>Effortless Heartbeats</h2>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6' }}>
                We understand that manually logging into a website every few months is unreliable. To prove you are alive, the system will actively attempt to reach you. You simply click a unique cryptographic link sent to your registered email to reset the countdown. 
              </p>
            </div>

          </div>

          <div style={{ marginTop: '40px', textAlign: 'center' }}>
            <Link href="/dashboard" className="btn btn-ghost-light">RETURN TO DASHBOARD</Link>
          </div>

        </div>
      </main>
    </>
  );
}
