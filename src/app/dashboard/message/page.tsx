"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function MessagePage() {
  const { user, loading, logOut } = useAuth();
  const router = useRouter();

  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchMessage = async () => {
      if (!user) return;
      try {
        const res = await fetch(`/api/db?email=${user.email}`);
        const data = await res.json();
        if (data && !data.error && data.finalMessage) {
          setText(data.finalMessage);
        }
      } catch (e) {
        console.error("Failed to fetch final message", e);
      } finally {
        setFetching(false);
      }
    };
    fetchMessage();
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setSaved(false);
    try {
      await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, data: { finalMessage: text } }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 4000);
    } catch (e) {
      console.error("Failed to save final message", e);
      alert("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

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
          <Link href="/dashboard/about" className="nav-link" style={{ color: "var(--color-ghost-gray)", fontSize: "12px" }}>ABOUT</Link>
          <button className="btn btn-ghost-light" style={{ marginLeft: "10px" }} onClick={logOut}>LOG OUT</button>
        </div>
      </header>

      <main style={{ padding: '120px 20px', minHeight: '100vh', display: 'flex', justifyContent: 'center' }}>
        <div className="card-dark-translucent" style={{ maxWidth: '800px', width: '100%', padding: '40px' }}>

          <h1 className="text-heading-lg" style={{ marginBottom: '10px' }}>FINAL MESSAGE</h1>
          <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '30px', fontSize: '14px', lineHeight: '1.6' }}>
            OPERATOR: {user.email}
          </p>

          <div style={{ background: 'rgba(0,0,0,0.4)', padding: '25px', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', marginBottom: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span style={{ color: 'var(--color-rebel-red)', fontSize: '16px' }}>◈</span>
              <h2 className="text-heading" style={{ color: 'var(--color-canvas-white)', fontSize: '20px' }}>THE EMOTIONAL CORE</h2>
            </div>
            <p style={{ color: 'var(--color-subtle-gray)', lineHeight: '1.7', fontSize: '13px' }}>
              This is the most important thing you will write here. When the Daemon triggers and the 
              EMAIL_DISPATCH protocol fires, this message is what your loved ones will receive. It is 
              your last words — your final transmission. Take your time. Say what matters. Everything 
              else in this system is mechanical; this is the part that is human.
            </p>
          </div>

          {fetching ? (
            <div style={{ color: 'var(--color-subtle-gray)', textAlign: 'center', padding: '40px 0', fontFamily: 'var(--font-oswald)', fontSize: '16px' }}>
              LOADING MESSAGE...
            </div>
          ) : (
            <>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write your final message here. This will be included in the Email Dispatch protocol when the system triggers."
                style={{
                  width: '100%',
                  minHeight: '300px',
                  padding: '20px',
                  background: 'rgba(0,0,0,0.5)',
                  color: 'var(--color-canvas-white)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 'var(--radius-md)',
                  fontFamily: 'inherit',
                  fontSize: '14px',
                  lineHeight: '1.8',
                  resize: 'vertical',
                  outline: 'none',
                }}
                onFocus={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.35)'; }}
                onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.15)'; }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                <span style={{ color: 'var(--color-subtle-gray)', fontSize: '12px', fontFamily: 'monospace' }}>
                  {text.length.toLocaleString()} character{text.length !== 1 ? 's' : ''}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  {saved && (
                    <span style={{ color: '#4ade80', fontSize: '12px', fontWeight: '700', letterSpacing: '0.5px' }}>
                      ✓ MESSAGE SAVED
                    </span>
                  )}
                  <button
                    className="btn btn-accent-dark"
                    onClick={handleSave}
                    disabled={saving}
                    style={{ opacity: saving ? 0.5 : 1 }}
                  >
                    {saving ? 'SAVING...' : 'SAVE'}
                  </button>
                </div>
              </div>
            </>
          )}

          <div style={{ marginTop: '40px', textAlign: 'center' }}>
            <Link href="/dashboard" className="btn btn-ghost-light">RETURN TO DASHBOARD</Link>
          </div>

        </div>
      </main>
    </>
  );
}
