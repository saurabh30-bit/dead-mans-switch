"use client";

import styles from "./dashboard.module.css";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

type ProtocolType = 'EMAIL_DISPATCH' | 'CLOUD_PURGE' | 'CREDENTIAL_SCRAMBLE';

interface Protocol {
  id: string;
  type: ProtocolType;
  target: string;
}

interface ActivityEntry {
  action: string;
  details: string;
  timestamp: string;
}

const REMINDER_OPTIONS = [60, 30, 14, 7, 3, 1];

export default function Dashboard() {
  const { user, loading, logOut } = useAuth();
  const router = useRouter();
  
  const [daysLeft, setDaysLeft] = useState(90);
  const [intervalDays, setIntervalDays] = useState(90);
  const [status, setStatus] = useState<string>("ARMED");
  const [protocols, setProtocols] = useState<Protocol[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([]);
  const [emailVerified, setEmailVerified] = useState(true);
  const [reminderDays, setReminderDays] = useState<number[]>([30, 7, 1]);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newType, setNewType] = useState<ProtocolType>('EMAIL_DISPATCH');
  const [newTarget, setNewTarget] = useState("");

  const [lastHeartbeatDate, setLastHeartbeatDate] = useState<string>("--");
  const [resendingVerification, setResendingVerification] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  const fetchData = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/db?email=${user.email}`);
      const data = await res.json();
      if (data && !data.error) {
        if (!data.isSetupComplete) {
          router.push("/dashboard/setup");
          return;
        }

        const lastHb = new Date(data.lastHeartbeat);
        setLastHeartbeatDate(lastHb.toLocaleString());
        const intDays = data.intervalDays || 90;
        setIntervalDays(intDays);
        setStatus(data.status || "ARMED");
        setProtocols(data.protocols || []);
        setActivityLog((data.activityLog || []).reverse());
        setEmailVerified(data.emailVerified !== false);
        setReminderDays(data.reminderDays || [30, 7, 1]);
        
        if (lastHb) {
          const now = new Date();
          const diffTime = Math.abs(now.getTime() - lastHb.getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          setDaysLeft(Math.max(0, intDays - diffDays));
        }
      } else {
        // First time setup - create the initial record and redirect to setup wizard
        const initialData = {
          lastHeartbeat: new Date().toISOString(),
          intervalDays: 90,
          status: "ARMED",
          isSetupComplete: false,
          protocols: []
        };
        await fetch('/api/db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: user.email, data: initialData })
        });
        router.push("/dashboard/setup");
      }
    } catch (e) {
      console.error("DB fetch error", e);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const updateDb = async (partialData: any) => {
    if (!user) return;
    await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, data: partialData })
    });
    fetchData();
  };

  const transmitHeartbeat = async () => {
    try {
      const res = await fetch('/api/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email })
      });
      const data = await res.json();
      if (data.success) {
        alert("Heartbeat Transmitted Successfully. You will receive an email confirmation.");
        fetchData();
      } else {
        alert("Failed to transmit heartbeat.");
      }
    } catch (e) {
      alert("Error transmitting heartbeat.");
    }
  };

  const toggleDisarm = async () => {
    const newStatus = status === "ARMED" ? "DISARMED" : "ARMED";
    await updateDb({ status: newStatus });
  };

  const addProtocol = async () => {
    if (!newTarget.trim()) return alert("Target cannot be empty");
    const newProtocol: Protocol = {
      id: Math.random().toString(36).substring(2, 9),
      type: newType,
      target: newTarget
    };
    const updated = [...protocols, newProtocol];
    await updateDb({ protocols: updated });
    // Log activity
    await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user?.email, data: {
        activityLog: [...activityLog.slice().reverse(), { action: 'PROTOCOL_ADDED', details: `${newType} → ${newTarget}`, timestamp: new Date().toISOString() }]
      }})
    });
    setIsAdding(false);
    setNewTarget("");
    fetchData();
  };

  const revokeProtocol = async (id: string) => {
    const target = protocols.find(p => p.id === id);
    const updated = protocols.filter(p => p.id !== id);
    await updateDb({ protocols: updated });
    if (target) {
      await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, data: {
          activityLog: [...activityLog.slice().reverse(), { action: 'PROTOCOL_REVOKED', details: `${target.type} → ${target.target}`, timestamp: new Date().toISOString() }]
        }})
      });
    }
    fetchData();
  };

  const dryRunProtocol = async (p: Protocol) => {
    try {
      const res = await fetch('/api/dryrun', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: p.type, target: p.target })
      });
      const data = await res.json();
      if (data.success) {
        alert(`[DRY RUN SUCCESS]\n\n${data.message}\n\nProof: ${data.proof || 'N/A'}${data.url ? '\n\nURL: ' + data.url : ''}`);
      } else {
        alert(`[DRY RUN FAILED]\n\n${data.message || data.error}`);
      }
    } catch (e) {
      alert('[DRY RUN ERROR] Failed to reach the server.');
    }
  };

  const forceExecuteDaemon = async () => {
    try {
      if (user) {
        const pastDate = new Date();
        pastDate.setDate(pastDate.getDate() - 100);
        await fetch('/api/db', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user.email,
            data: {
              lastHeartbeat: pastDate.toISOString(),
              status: 'ARMED'
            }
          })
        });
      }

      const res = await fetch('/api/cron/daemon');
      const data = await res.json();
      
      if (data.previewUrl) {
         alert(`SYSTEM TRIGGERED!\n\nDaemon detected missed heartbeat.\nProtocols executed.\n\nOpening Encrypted Dispatch Email...`);
         window.open(data.previewUrl, '_blank');
      } else {
         alert(`Daemon execution complete. ${data.triggeredCount || 0} switches triggered.`);
      }
      fetchData();
    } catch (e) {
      alert("Daemon execution failed.");
    }
  };

  const toggleReminder = async (day: number) => {
    let newReminders: number[];
    if (reminderDays.includes(day)) {
      newReminders = reminderDays.filter(d => d !== day);
    } else {
      newReminders = [...reminderDays, day].sort((a, b) => b - a);
    }
    setReminderDays(newReminders);
    await updateDb({ reminderDays: newReminders });
  };

  const resendVerification = async () => {
    setResendingVerification(true);
    try {
      await fetch('/api/resend-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email })
      });
      alert('Verification email resent. Check your GitHub notifications.');
    } catch {
      alert('Failed to resend verification email.');
    }
    setResendingVerification(false);
  };

  if (loading) {
    return <div style={{ color: 'white', padding: '140px 30px', fontFamily: 'var(--font-oswald)', fontSize: '24px' }}>AUTHENTICATING SYSTEM...</div>;
  }

  if (!user) {
    return (
      <div style={{ color: 'white', padding: '140px 30px', fontFamily: 'var(--font-oswald)', textAlign: 'center' }}>
        <div style={{ fontSize: '24px', marginBottom: '20px' }}>ACCESS DENIED</div>
        <p style={{ color: '#666', fontSize: '14px', marginBottom: '30px' }}>You must authenticate to access the Command Center.</p>
        <a href="/" className="btn btn-accent-dark" style={{ textDecoration: 'none' }}>RETURN TO LOGIN</a>
      </div>
    );
  }

  const getTypeName = (t: string) => t.replace(/_/g, ' ');
  
  const getActivityColor = (action: string) => {
    if (action.includes('HEARTBEAT')) return '#4ade80';
    if (action.includes('PROTOCOL_ADDED')) return '#60a5fa';
    if (action.includes('PROTOCOL_REVOKED')) return '#f87171';
    if (action.includes('DAEMON') || action.includes('TRIGGER')) return '#ff3333';
    if (action.includes('VERIFIED')) return '#4ade80';
    if (action.includes('CREATED')) return '#a78bfa';
    return '#666';
  };

  const formatActivityTime = (ts: string) => {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString();
  };

  return (
    <>
      <header className="nav">
        <Link href="/" className="font-display" style={{ fontSize: "20px" }}>
          DEAD MAN'S SWITCH
        </Link>
        <div style={{ display: "flex", gap: "var(--spacing-20)", alignItems: "center" }}>
          <Link href="/dashboard/message" className="nav-link" style={{ color: "var(--color-rebel-red)", fontSize: "12px" }}>FINAL MESSAGE</Link>
          <Link href="/dashboard/security" className="nav-link" style={{ color: "var(--color-ghost-gray)", fontSize: "12px" }}>TRUST & SECURITY</Link>
          <Link href="/dashboard/about" className="nav-link" style={{ color: "var(--color-ghost-gray)", fontSize: "12px" }}>ABOUT</Link>
          <button className="btn btn-ghost-light" style={{ marginLeft: "10px" }} onClick={logOut}>LOG OUT</button>
        </div>
      </header>

      <main className={styles.dashboard}>
        <div className="container">
          
          {/* Email Verification Banner */}
          {!emailVerified && (
            <div className={styles.verifyBanner}>
              <div className={styles.verifyBannerText}>
                ⚠ Your email address has not been verified. Please check your GitHub notifications for a verification link.
              </div>
              <button className={styles.verifyBannerBtn} onClick={resendVerification} disabled={resendingVerification}>
                {resendingVerification ? 'SENDING...' : 'RESEND'}
              </button>
            </div>
          )}

          <div className={styles.header}>
            <div>
              <h1 className="text-heading-lg" style={{ color: "var(--color-canvas-white)" }}>COMMAND CENTER</h1>
              <div style={{ color: "var(--color-subtle-gray)", fontSize: "14px" }}>OPERATOR: {user.email}</div>
            </div>
            <button className="btn btn-accent-dark" onClick={transmitHeartbeat}>
              TRANSMIT HEARTBEAT
            </button>
          </div>

          <div className={styles.grid}>
            {/* Main Content Column */}
            <div style={{ display: "flex", flexDirection: "column" }}>
              
              <div className={`${styles.card} card-dark-translucent`}>
                <div className={styles.cardHeader}>
                  <div className="text-heading">CONFIGURED PROTOCOLS</div>
                  {!isAdding && (
                    <button className="btn btn-accent-transparent" onClick={() => setIsAdding(true)}>+ ADD</button>
                  )}
                </div>

                {isAdding && (
                  <div style={{ padding: "15px", marginBottom: "15px", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "4px" }}>
                    <div style={{ marginBottom: "10px" }}>
                      <select 
                        value={newType} 
                        onChange={e => setNewType(e.target.value as ProtocolType)}
                        style={{ width: "100%", padding: "8px", background: "rgba(0,0,0,0.5)", color: "white", border: "1px solid rgba(255,255,255,0.2)" }}
                      >
                        <option value="EMAIL_DISPATCH">Email Dispatch (GitHub Notification)</option>
                        <option value="CLOUD_PURGE">Cloud Purge (GitHub API Delete)</option>
                        <option value="CREDENTIAL_SCRAMBLE">Credential Scramble (Webhook POST)</option>
                      </select>
                    </div>
                    <div style={{ marginBottom: "10px" }}>
                      <input 
                        type="text" 
                        placeholder="Target (email, username/repo, or webhook URL)" 
                        value={newTarget}
                        onChange={e => setNewTarget(e.target.value)}
                        style={{ width: "100%", padding: "8px", background: "rgba(0,0,0,0.5)", color: "white", border: "1px solid rgba(255,255,255,0.2)" }}
                      />
                    </div>
                    <div style={{ display: "flex", gap: "10px" }}>
                      <button className="btn btn-accent-dark" onClick={addProtocol} style={{ padding: "5px 15px", fontSize: "12px" }}>SAVE</button>
                      <button className="btn btn-ghost-light" onClick={() => setIsAdding(false)} style={{ padding: "5px 15px", fontSize: "12px" }}>CANCEL</button>
                    </div>
                  </div>
                )}

                <div className={styles.actionList}>
                  {protocols.length === 0 && (
                    <div style={{ color: "var(--color-subtle-gray)", fontSize: "14px", fontStyle: "italic" }}>No protocols configured.</div>
                  )}
                  {protocols.map(p => (
                    <div className={styles.actionItem} key={p.id}>
                      <div className={styles.actionInfo}>
                        <div>
                          <div className={styles.actionName}>{getTypeName(p.type)}</div>
                          <div className={styles.actionTarget}>TARGET: {p.target}</div>
                        </div>
                      </div>
                      <button className="btn btn-ghost-light" onClick={() => dryRunProtocol(p)} style={{ padding: "5px 10px", fontSize: "12px", border: "1px solid var(--color-subtle-gray)", color: "var(--color-subtle-gray)" }}>DRY RUN</button>
                      <button className="btn btn-ghost-light" onClick={() => revokeProtocol(p.id)} style={{ padding: "5px 10px", fontSize: "12px", border: "none", color: "var(--color-rebel-red)" }}>REVOKE</button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Activity Log */}
              <div className={`${styles.card} card-dark-translucent`}>
                <div className={styles.cardHeader}>
                  <div className="text-heading">ACTIVITY LOG</div>
                </div>
                <div className={styles.activityLog}>
                  {activityLog.length === 0 && (
                    <div style={{ color: "var(--color-subtle-gray)", fontSize: "14px", fontStyle: "italic" }}>No activity recorded yet.</div>
                  )}
                  {activityLog.map((entry, idx) => (
                    <div className={styles.activityEntry} key={idx}>
                      <div className={styles.activityDot} style={{ background: getActivityColor(entry.action) }} />
                      <div className={styles.activityContent}>
                        <div className={styles.activityAction}>{getTypeName(entry.action)}</div>
                        <div className={styles.activityDetails}>{entry.details}</div>
                      </div>
                      <div className={styles.activityTime}>{formatActivityTime(entry.timestamp)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "0" }}>
                <Link href="/dashboard/message" className="btn btn-ghost-light" style={{ flex: 1, textAlign: "center", display: "block", borderColor: "var(--color-rebel-red)", color: "var(--color-rebel-red)" }}>
                  ✉ COMPOSE FINAL MESSAGE
                </Link>
                <Link href="/dashboard/integrations" className="btn btn-ghost-light" style={{ flex: 1, textAlign: "center", display: "block" }}>
                  MANAGE INTEGRATIONS
                </Link>
              </div>

            </div>

            {/* Sidebar Column */}
            <div style={{ display: "flex", flexDirection: "column" }}>
              
              <div className={`${styles.card} card-dark-translucent`} style={{ textAlign: "center" }}>
                <div style={{ 
                  display: "inline-block", 
                  padding: "4px 12px", 
                  border: `1px solid ${status === 'ARMED' ? 'var(--color-rebel-red)' : 'var(--color-subtle-gray)'}`, 
                  borderRadius: "80px", 
                  color: status === 'ARMED' ? 'var(--color-rebel-red)' : 'var(--color-subtle-gray)', 
                  fontSize: "12px", 
                  fontWeight: "700", 
                  letterSpacing: "1px", 
                  marginBottom: "10px" 
                }}>
                  SYSTEM {status}
                </div>
                <div>
                  <div className={styles.countdown}>{status === 'ARMED' ? daysLeft : '--'}</div>
                  <div className={styles.countdownLabel}>DAYS REMAINING</div>
                </div>
                <div style={{ marginTop: "15px", padding: "10px", background: "rgba(0,0,0,0.4)", borderRadius: "4px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ color: "var(--color-ghost-gray)", fontSize: "10px", fontWeight: "bold", marginBottom: "4px" }}>LAST CHECKED</div>
                  <div style={{ color: "var(--color-subtle-gray)", fontSize: "12px", fontFamily: "monospace" }}>{lastHeartbeatDate}</div>
                </div>
                <p style={{ color: "var(--color-subtle-gray)", fontSize: "12px", marginTop: "var(--spacing-20)", lineHeight: "1.6" }}>
                  Failure to transmit heartbeat will trigger irreversible protocol execution.
                </p>
              </div>

              {/* Reminder Schedule Config */}
              <div className={`${styles.card} card-dark-translucent`}>
                <div className={styles.cardHeader}>
                  <div className="text-heading">REMINDER SCHEDULE</div>
                </div>
                <p style={{ color: "var(--color-subtle-gray)", fontSize: "12px", marginBottom: "10px" }}>
                  Select when to receive email reminders before your timer expires:
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {REMINDER_OPTIONS.map(day => (
                    <button
                      key={day}
                      className={`${styles.reminderChip} ${reminderDays.includes(day) ? styles.reminderChipActive : styles.reminderChipInactive}`}
                      onClick={() => toggleReminder(day)}
                    >
                      {reminderDays.includes(day) ? '✓' : '+'} {day}D
                    </button>
                  ))}
                </div>
                {reminderDays.length > 0 && (
                  <p style={{ color: "var(--color-ghost-gray)", fontSize: "11px", marginTop: "10px" }}>
                    You will be reminded at: {reminderDays.sort((a,b) => b-a).map(d => `${d} days`).join(', ')} before trigger.
                  </p>
                )}
              </div>

              <div className={`${styles.card} card-dark-translucent ${styles.dangerZone}`}>
                <div className={styles.cardHeader} style={{ borderBottom: "1px solid rgba(130, 30, 30, 0.3)" }}>
                  <div className="text-heading" style={{ color: "var(--color-rebel-red)" }}>DANGER ZONE</div>
                </div>
                <p style={{ color: "var(--color-subtle-gray)", fontSize: "12px", marginBottom: "var(--spacing-20)" }}>
                  Manual override controls. These actions cannot be undone.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-10)" }}>
                  <button className="btn btn-ghost-light" onClick={toggleDisarm} style={{ width: "100%", borderColor: "rgba(255,255,255,0.2)" }}>
                    {status === 'ARMED' ? 'DISARM PROTOCOL' : 'ARM PROTOCOL'}
                  </button>
                  <button className="btn btn-accent-dark" style={{ width: "100%", opacity: status === 'ARMED' ? 1 : 0.5 }} onClick={forceExecuteDaemon} disabled={status !== 'ARMED'}>
                    FORCE EXECUTE DAEMON
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </main>
    </>
  );
}
