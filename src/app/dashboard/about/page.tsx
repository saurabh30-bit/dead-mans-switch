"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";

export default function AboutPage() {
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
          <Link href="/dashboard/security" className="nav-link" style={{ color: "var(--color-ghost-gray)", fontSize: "12px" }}>TRUST & SECURITY</Link>
          <Link href="/dashboard/about" className="nav-link" style={{ color: "var(--color-rebel-red)", fontSize: "12px" }}>ABOUT</Link>
          <button className="btn btn-ghost-light" style={{ marginLeft: "10px" }} onClick={logOut}>LOG OUT</button>
        </div>
      </header>

      <main style={{ padding: '120px 20px', minHeight: '100vh', display: 'flex', justifyContent: 'center' }}>
        <div className="card-dark-translucent" style={{ maxWidth: '800px', width: '100%', padding: '40px' }}>
          
          <h1 className="text-heading-lg" style={{ marginBottom: '10px' }}>ABOUT THE SYSTEM</h1>
          <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '40px', fontSize: '18px' }}>
            Built for longevity. Engineered for certainty.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', marginBottom: '15px' }}>Who Built This?</h2>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6', marginBottom: '15px' }}>
                Dead Man's Switch is maintained by an independent group of privacy advocates and security engineers. We built this because we couldn't find a service we trusted enough to hand over the keys to our own digital afterlives.
              </p>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6' }}>
                We believe that the data you create during your life belongs to you, and you alone should have the power to decide what happens to it when you are gone. Not massive tech conglomerates, not data brokers, and not search algorithms.
              </p>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', marginBottom: '15px' }}>System Longevity</h2>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6', marginBottom: '15px' }}>
                A dead man's switch is useless if the underlying service shuts down before you do. 
              </p>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6', marginBottom: '15px' }}>
                To guarantee longevity, our architecture is decentralized and deeply integrated with massive, reliable platforms (GitHub, Vercel). The core database is backed by immutable GitHub Gists, and the execution engine runs on edge networks that require virtually zero maintenance.
              </p>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6' }}>
                We guarantee that the core Daemon and protocol dispatchers will remain operational for at least the next 20 years.
              </p>
            </div>

            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px' }}>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', marginBottom: '15px' }}>Open Audit</h2>
              <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.6' }}>
                Trust is earned through transparency. The critical execution paths (the Daemon and encryption handlers) are open to public audit. We welcome security researchers to inspect our zero-knowledge claims.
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
