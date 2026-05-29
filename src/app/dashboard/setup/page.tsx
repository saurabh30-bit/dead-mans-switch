"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

type ProtocolType = 'EMAIL_DISPATCH' | 'CLOUD_PURGE' | 'CREDENTIAL_SCRAMBLE';

export default function SetupWizard() {
  const { user, loading, logOut } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [intervalDays, setIntervalDays] = useState(90);
  const [protocolType, setProtocolType] = useState<ProtocolType>('EMAIL_DISPATCH');
  const [protocolTarget, setProtocolTarget] = useState("");
  
  const [isDryRunning, setIsDryRunning] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    } else if (user) {
      setProtocolTarget(user.email); // Default to user's email for the first protocol
    }
  }, [user, loading, router]);

  const updateDb = async (partialData: any) => {
    if (!user) return;
    await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, data: partialData })
    });
  };

  const handleCompleteSetup = async () => {
    await updateDb({
      intervalDays,
      isSetupComplete: true,
      protocols: [
        {
          id: Math.random().toString(36).substring(2, 9),
          type: protocolType,
          target: protocolTarget
        }
      ]
    });
    router.push("/dashboard");
  };

  const handleDryRun = async () => {
    setIsDryRunning(true);
    setDryRunResult(null);
    try {
      const res = await fetch('/api/dryrun', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: protocolType, target: protocolTarget })
      });
      const data = await res.json();
      if (data.success) {
        setDryRunResult(`[SUCCESS] ${data.message}\nProof: ${data.proof || 'N/A'}`);
      } else {
        setDryRunResult(`[FAILED] ${data.message || data.error}`);
      }
    } catch (e) {
      setDryRunResult('[ERROR] Failed to reach the server.');
    }
    setIsDryRunning(false);
  };

  if (loading || !user) {
    return <div style={{ color: 'white', padding: '140px 30px', fontFamily: 'var(--font-oswald)', fontSize: '24px', textAlign: 'center' }}>INITIALIZING SETUP...</div>;
  }

  return (
    <>
      <header className="nav">
        <div className="font-display" style={{ fontSize: "20px" }}>
          DEAD MAN'S SWITCH — SETUP
        </div>
        <button className="btn btn-ghost-light" onClick={logOut}>LOG OUT</button>
      </header>

      <main style={{ padding: '120px 20px', minHeight: '100vh', display: 'flex', justifyContent: 'center' }}>
        <div className="card-dark-translucent" style={{ maxWidth: '600px', width: '100%', padding: '40px' }}>
          
          {/* STEP 0: Introduction */}
          {step === 0 && (
            <div>
              <h1 className="text-heading-lg" style={{ marginBottom: '20px' }}>HOW IT WORKS</h1>
              <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '15px', lineHeight: '1.6' }}>
                Welcome to the Dead Man's Switch. This system is designed to ensure your digital footprint is handled exactly as you wish in the event of your death or permanent incapacitation.
              </p>
              <ul style={{ color: 'var(--color-subtle-gray)', marginBottom: '30px', paddingLeft: '20px', lineHeight: '1.6' }}>
                <li style={{ marginBottom: '10px' }}><strong>The Heartbeat:</strong> The system will monitor a countdown timer. You must periodically click a link sent to your email to prove you are alive.</li>
                <li style={{ marginBottom: '10px' }}><strong>The Protocols:</strong> If the timer hits zero, the system will irrevocably execute your configured actions (send emails, delete cloud drives, or trigger webhooks).</li>
                <li style={{ marginBottom: '10px' }}><strong>Zero Knowledge:</strong> We rely entirely on the interval timer. No human intervention can stop the execution once the countdown hits zero.</li>
              </ul>
              <button className="btn btn-accent-dark" style={{ width: '100%' }} onClick={() => setStep(1)}>
                I UNDERSTAND — PROCEED
              </button>
            </div>
          )}

          {/* STEP 1: Interval */}
          {step === 1 && (
            <div>
              <h1 className="text-heading-lg" style={{ marginBottom: '20px' }}>SET YOUR INTERVAL</h1>
              <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '30px', lineHeight: '1.6' }}>
                How long should the system wait without hearing from you before executing the protocols?
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '30px' }}>
                {[30, 90, 180, 365].map(days => (
                  <button 
                    key={days}
                    className={`btn ${intervalDays === days ? 'btn-accent-dark' : 'btn-ghost-light'}`}
                    style={{ justifyContent: 'flex-start', padding: '15px 20px' }}
                    onClick={() => setIntervalDays(days)}
                  >
                    {days} DAYS
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost-light" style={{ flex: 1 }} onClick={() => setStep(0)}>BACK</button>
                <button className="btn btn-accent-dark" style={{ flex: 1 }} onClick={() => setStep(2)}>NEXT</button>
              </div>
            </div>
          )}

          {/* STEP 2: Protocol Target */}
          {step === 2 && (
            <div>
              <h1 className="text-heading-lg" style={{ marginBottom: '20px' }}>ADD A PROTOCOL</h1>
              <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '30px', lineHeight: '1.6' }}>
                What is the first action the system should take when the countdown reaches zero? (You can add more later).
              </p>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', color: 'var(--color-subtle-gray)', marginBottom: '10px', fontSize: '12px' }}>ACTION TYPE</label>
                <select 
                  value={protocolType} 
                  onChange={e => setProtocolType(e.target.value as ProtocolType)}
                  style={{ width: "100%", padding: "12px", background: "rgba(0,0,0,0.5)", color: "white", border: "1px solid rgba(255,255,255,0.2)", borderRadius: '4px' }}
                >
                  <option value="EMAIL_DISPATCH">Email Dispatch (GitHub Notification)</option>
                  <option value="CLOUD_PURGE">Cloud Purge (GitHub API Delete)</option>
                  <option value="CREDENTIAL_SCRAMBLE">Credential Scramble (Webhook POST)</option>
                </select>
              </div>
              <div style={{ marginBottom: '30px' }}>
                <label style={{ display: 'block', color: 'var(--color-subtle-gray)', marginBottom: '10px', fontSize: '12px' }}>TARGET</label>
                <input 
                  type="text" 
                  placeholder="Target (email, username/repo, or webhook URL)" 
                  value={protocolTarget}
                  onChange={e => setProtocolTarget(e.target.value)}
                  style={{ width: "100%", padding: "12px", background: "rgba(0,0,0,0.5)", color: "white", border: "1px solid rgba(255,255,255,0.2)", borderRadius: '4px' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost-light" style={{ flex: 1 }} onClick={() => setStep(1)}>BACK</button>
                <button className="btn btn-accent-dark" style={{ flex: 1 }} onClick={() => setStep(3)}>NEXT</button>
              </div>
            </div>
          )}

          {/* STEP 3: Dry Run */}
          {step === 3 && (
            <div>
              <h1 className="text-heading-lg" style={{ marginBottom: '20px', color: 'var(--color-rebel-red)' }}>PROVE IT WORKS</h1>
              <p style={{ color: 'var(--color-subtle-gray)', marginBottom: '20px', lineHeight: '1.6' }}>
                We don't expect you to trust us blindly. Perform a DRY RUN now to execute the protocol immediately and verify the results.
              </p>
              
              <div style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid var(--color-rebel-red)', padding: '20px', borderRadius: '4px', marginBottom: '30px' }}>
                <div style={{ color: 'var(--color-rebel-red)', fontWeight: 'bold', marginBottom: '10px' }}>{protocolType.replace('_', ' ')}</div>
                <div style={{ color: 'var(--color-ghost-gray)', fontSize: '14px', marginBottom: '20px' }}>TARGET: {protocolTarget}</div>
                <button 
                  className="btn btn-accent-transparent" 
                  style={{ width: '100%' }} 
                  onClick={handleDryRun}
                  disabled={isDryRunning}
                >
                  {isDryRunning ? 'EXECUTING...' : 'TRIGGER DRY RUN'}
                </button>
                
                {dryRunResult && (
                  <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.2)', fontSize: '12px', whiteSpace: 'pre-wrap', color: dryRunResult.includes('[SUCCESS]') ? '#4ade80' : '#f87171' }}>
                    {dryRunResult}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost-light" style={{ flex: 1 }} onClick={() => setStep(2)}>BACK</button>
                <button className="btn btn-accent-dark" style={{ flex: 1 }} onClick={handleCompleteSetup}>ARM SYSTEM</button>
              </div>
            </div>
          )}

        </div>
      </main>
    </>
  );
}
