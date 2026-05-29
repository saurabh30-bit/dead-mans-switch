"use client";

import styles from "./page.module.css";
import Link from "next/link";
import HorrorBackground from "@/components/HorrorBackground";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.faqItem}>
      <button className={styles.faqQuestion} onClick={() => setOpen(!open)}>
        <span>{question}</span>
        <span className={`${styles.faqChevron} ${open ? styles.faqChevronOpen : ''}`}>▼</span>
      </button>
      {open && <div className={styles.faqAnswer}>{answer}</div>}
    </div>
  );
}

function GlitchTerminal() {
  const [lines, setLines] = useState<string[]>([]);
  
  useEffect(() => {
    const commands = [
      "> INITIATING PURGE PROTOCOL...",
      "> BYPASSING 2FA...",
      "> CONNECTING TO CLOUD API...",
      "  [SUCCESS] AUTH TOKEN ACQUIRED",
      "> RM -RF /VAULT/PERSONAL_PHOTOS",
      "  DELETING 14,203 FILES... [DONE]",
      "> CONNECTING TO ICLOUD...",
      "> OVERWRITING BACKUPS WITH ZERO-FILL...",
      "  [DONE]",
      "> SCRAMBLING PASSWORDS... 256-BIT ENTROPY",
      "  [CRITICAL] LOCKOUT COMPLETE",
      "> GHOSTS PURGED."
    ];
    
    let i = 0;
    const interval = setInterval(() => {
      if (i < commands.length) {
        setLines(prev => [...prev, commands[i]]);
        i++;
      }
    }, 800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.glitchTerminal}>
      <div className={styles.terminalHeader}>TERMINAL // DEAD_MAN_DAEMON</div>
      <div className={styles.terminalBody}>
        {lines.filter(Boolean).map((line, idx) => (
          <div key={idx} className={line.includes("RM") || line.includes("CRITICAL") || line.includes("PURGED") ? styles.terminalRed : styles.terminalWhite}>
            {line}
          </div>
        ))}
        <div className={styles.cursor}>_</div>
      </div>
    </div>
  );
}

function AuthModal({ onClose }: { onClose: () => void }) {
  const { signIn, register } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const result = mode === 'login' 
      ? await signIn(email, password)
      : await register(email, password);

    setSubmitting(false);

    if (result.success) {
      router.push('/dashboard');
    } else {
      setError(result.error || 'Authentication failed');
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{
        background: '#0a0a0a', border: '1px solid rgba(255,50,50,0.3)',
        borderRadius: '8px', padding: '40px', width: '100%', maxWidth: '400px',
        fontFamily: 'var(--font-oswald)', position: 'relative'
      }}>
        <button onClick={onClose} style={{
          position: 'absolute', top: '15px', right: '15px',
          background: 'none', border: 'none', color: '#666', fontSize: '20px', cursor: 'pointer'
        }}>✕</button>

        <h2 style={{ color: '#ff3333', fontSize: '24px', marginBottom: '5px', letterSpacing: '2px' }}>
          {mode === 'login' ? 'AUTHENTICATE' : 'INITIALIZE ACCOUNT'}
        </h2>
        <p style={{ color: '#666', fontSize: '12px', marginBottom: '25px' }}>
          {mode === 'login' 
            ? 'Enter your credentials. Wrong password will be rejected.' 
            : 'Create a new operator account. Password is hashed server-side.'}
        </p>

        {error && (
          <div style={{
            background: 'rgba(255,0,0,0.1)', border: '1px solid rgba(255,0,0,0.3)',
            color: '#ff4444', padding: '10px', borderRadius: '4px', fontSize: '13px', marginBottom: '15px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '15px' }}>
            <label style={{ color: '#888', fontSize: '11px', letterSpacing: '1px', display: 'block', marginBottom: '5px' }}>EMAIL</label>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              style={{
                width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.15)', color: 'white', borderRadius: '4px',
                fontSize: '14px', fontFamily: 'monospace'
              }}
              placeholder="operator@example.com"
            />
          </div>
          <div style={{ marginBottom: '25px' }}>
            <label style={{ color: '#888', fontSize: '11px', letterSpacing: '1px', display: 'block', marginBottom: '5px' }}>MASTER PASSPHRASE</label>
            <input
              type="password" required value={password} onChange={e => setPassword(e.target.value)}
              minLength={8}
              style={{
                width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.15)', color: 'white', borderRadius: '4px',
                fontSize: '14px', fontFamily: 'monospace'
              }}
              placeholder="••••••••••"
            />
            {mode === 'register' && password.length > 0 && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ display: 'flex', gap: '3px', marginBottom: '5px' }}>
                  {[1,2,3,4].map(i => (
                    <div key={i} style={{
                      flex: 1, height: '3px', borderRadius: '2px',
                      background: password.length >= i * 3 
                        ? (password.length >= 12 ? '#4ade80' : password.length >= 8 ? '#fbbf24' : '#f87171')
                        : 'rgba(255,255,255,0.1)'
                    }} />
                  ))}
                </div>
                <div style={{ color: password.length >= 12 ? '#4ade80' : password.length >= 8 ? '#fbbf24' : '#f87171', fontSize: '10px' }}>
                  {password.length < 8 ? `${8 - password.length} more characters needed` : password.length >= 12 ? 'STRONG' : 'ACCEPTABLE'}
                </div>
              </div>
            )}
          </div>
          <button type="submit" disabled={submitting} className="btn btn-accent-dark" style={{ width: '100%', padding: '12px', fontSize: '14px' }}>
            {submitting ? 'PROCESSING...' : (mode === 'login' ? 'LOGIN' : 'CREATE ACCOUNT')}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            style={{ background: 'none', border: 'none', color: '#888', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            {mode === 'login' ? "Don't have an account? Register" : 'Already have an account? Login'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const heroContentRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const router = useRouter();
  const [showAuth, setShowAuth] = useState(false);

  const handleActivate = () => {
    if (user) {
      router.push("/dashboard");
    } else {
      setShowAuth(true);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!heroContentRef.current) return;
      const { innerWidth, innerHeight } = window;
      const x = (e.clientX / innerWidth - 0.5) * 20;
      const y = (e.clientY / innerHeight - 0.5) * -20;
      heroContentRef.current.style.transform = `perspective(1000px) rotateX(${y}deg) rotateY(${x}deg) translateZ(50px)`;
    };

    const handleMouseLeave = () => {
      if (!heroContentRef.current) return;
      heroContentRef.current.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)`;
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.body.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      document.body.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  return (
    <>
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

      <header className="nav">
        <div className="font-display" style={{ fontSize: "24px" }}>DEAD MAN'S SWITCH</div>
        <div style={{ display: "flex", gap: "var(--spacing-30)" }}>
          <Link href="#protocol" className="nav-link" style={{ color: "var(--color-ghost-gray)" }}>THE PROTOCOL</Link>
          <Link href="/dashboard" className="nav-link" style={{ color: "var(--color-rebel-red)" }}>DASHBOARD</Link>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <HorrorBackground />
          <div className={styles.heroOverlay}></div>
          
          <div className={styles.heroContent} ref={heroContentRef}>
            <h1 className="text-display" style={{ color: "var(--color-canvas-white)", marginBottom: "var(--spacing-20)", textShadow: "0 10px 30px rgba(0,0,0,0.8)" }}>
              OBLIVION IS <span style={{ color: "var(--color-rebel-red)" }}>GUARANTEED</span>.
            </h1>
            
            <p className={styles.subHeadline}>
              Ensure your digital footprint doesn't outlive you. A secure, automated protocol that completely purges your files, scrambles your passwords, and sends your final encrypted messages when your heartbeat stops.
            </p>
            
            <div className={styles.actionGroup}>
              <button onClick={handleActivate} className="btn btn-accent-dark">
                {user ? "ENTER DASHBOARD" : "ACTIVATE SWITCH (LOGIN)"}
              </button>
              <Link href="#protocol" className="btn btn-ghost-light">
                READ THE PROTOCOL
              </Link>
            </div>
          </div>
        </section>

        <div className={styles.whiteSectionsContainer}>
          <section id="protocol" className={styles.features}>
            <div className="container">
              <h2 className="text-heading-lg" style={{ color: "var(--color-midnight-screen)", marginBottom: "var(--spacing-10)" }}>
                IRREVERSIBLE PROTOCOLS
              </h2>
              <p style={{ color: "var(--color-subtle-gray)", maxWidth: "500px" }}>
                Our system checks for your activity at configured intervals. If you fail to respond, the protocol executes unconditionally.
              </p>

              <div className={styles.featureGrid}>
                <div className={styles.featureCard}>
                  <h3 className="text-heading">1. THE SILENCE</h3>
                  <p>You set the countdown interval. 30 days, 90 days, 1 year. We ping you. You respond to confirm you are alive. If you don't, the timer hits zero.</p>
                </div>
                <div className={styles.featureCard}>
                  <h3 className="text-heading">2. THE SCRAMBLE</h3>
                  <p>The system connects to your social accounts and violently scrambles your passwords with 256-bit entropy. You are locked out permanently. Your legacy is sealed.</p>
                </div>
                <div className={styles.featureCard}>
                  <h3 className="text-heading">3. THE PURGE</h3>
                  <p>Automated API calls delete designated cloud directories—Google Drive, Dropbox, AWS. No traces left behind. Your final encrypted vault is emailed to your trusted contacts.</p>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.horrorSection1}>
            <div className="container">
              <div className={styles.horrorGrid}>
                <div>
                  <div className={styles.bloodText}>Digital Decay</div>
                  <h2 className="text-heading-lg" style={{ color: "var(--color-midnight-screen)", marginBottom: "var(--spacing-20)" }}>
                    GHOSTS IN THE MACHINE
                  </h2>
                  <p style={{ color: "var(--color-midnight-screen)", opacity: 0.8, fontSize: "18px", marginBottom: "var(--spacing-20)" }}>
                    Every search query, every private message, every deleted photo—they don't disappear when you do. They linger on corporate servers, waiting to be unearthed by algorithms or data breaches. 
                  </p>
                  <p style={{ color: "var(--color-midnight-screen)", opacity: 0.8, fontSize: "18px" }}>
                    The Switch doesn't just ask nicely for deletion. It executes cryptographically signed purge requests across your entire attack surface. It leaves nothing but dead links and scrambled cipher text.
                  </p>
                </div>
                <GlitchTerminal />
              </div>
            </div>
          </section>

          <section className={styles.horrorSection2}>
            <div className="container">
              <h2 className={styles.largeStatement}>
                THERE IS NO UNDO.
                <span>ONCE TRIGGERED, IT IS FINAL.</span>
              </h2>
              <p style={{ color: "var(--color-midnight-screen)", opacity: 0.7, maxWidth: "600px", margin: "0 auto", fontSize: "18px" }}>
                We hold no keys. The encryption relies entirely on the interval timer. If you die, the decrypt keys are sent to your designated survivors, and the purge keys execute the kill scripts. No human intervention can stop the process once the countdown hits zero.
              </p>
            </div>
          </section>
        </div>

          {/* How It Works Section - Dark */}
          <section className={styles.howItWorks}>
            <div className="container">
              <h2 className="text-heading-lg" style={{ color: "var(--color-canvas-white)", marginBottom: "var(--spacing-10)" }}>
                HOW IT WORKS
              </h2>
              <p style={{ color: "var(--color-subtle-gray)", maxWidth: "500px", margin: "0 auto" }}>
                Three steps between you and complete digital sovereignty.
              </p>
              <div className={styles.stepsGrid}>
                <div className={styles.stepCard}>
                  <div className={styles.stepNumber}>01</div>
                  <div className={styles.stepTitle}>SET YOUR TIMER</div>
                  <div className={styles.stepDesc}>Choose a countdown interval — 30 days, 90 days, or a full year. This is how long the system waits without hearing from you before it acts.</div>
                </div>
                <div className={styles.stepCard}>
                  <div className={styles.stepNumber}>02</div>
                  <div className={styles.stepTitle}>PROVE YOU&apos;RE ALIVE</div>
                  <div className={styles.stepDesc}>Periodically click a secure link sent to your email, or log in and hit the heartbeat button. Each check-in resets your countdown to zero.</div>
                </div>
                <div className={styles.stepCard}>
                  <div className={styles.stepNumber}>03</div>
                  <div className={styles.stepTitle}>PROTOCOLS EXECUTE</div>
                  <div className={styles.stepDesc}>If the countdown hits zero, your configured protocols fire automatically — sending final messages, purging cloud storage, or scrambling credentials. No human can stop it.</div>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ Section */}
          <section className={styles.faqSection}>
            <div className="container">
              <h2 className="text-heading-lg" style={{ color: "var(--color-canvas-white)", marginBottom: "var(--spacing-10)", textAlign: "center" }}>
                FREQUENTLY ASKED QUESTIONS
              </h2>
              <div className={styles.faqList}>
                <FAQItem
                  question="What if I just forget to check in?"
                  answer="The system sends you configurable reminder emails at 30, 7, and 1 day before your timer expires. You can also set a longer interval (e.g. 365 days) if you travel frequently or simply want a larger safety buffer."
                />
                <FAQItem
                  question="Can I undo it once the protocols start executing?"
                  answer="No. Once the countdown reaches zero and the Daemon triggers, the execution is irrevocable. This is by design — the system must be trustworthy enough that no one, including us, can interfere with your final wishes."
                />
                <FAQItem
                  question="What if YOUR servers go down?"
                  answer="Our architecture is built on top of GitHub and Vercel — two of the most reliable platforms on the internet. The database is stored as an encrypted GitHub Gist, and the Daemon runs on Vercel's edge network. Even if our domain disappears, the cron job continues executing independently."
                />
                <FAQItem
                  question="Is my data encrypted?"
                  answer="Yes. Your master passphrase is never stored — only a one-way SHA-256 hash. Protocol targets and final messages are stored server-side but the system is designed with a zero-knowledge architecture so that no admin can read your sensitive payloads."
                />
                <FAQItem
                  question="How much does it cost?"
                  answer="Dead Man's Switch is currently free for all users. We believe digital legacy is a fundamental right, not a premium feature."
                />
                <FAQItem
                  question="Can someone else trigger my switch?"
                  answer="No. Only you can transmit a heartbeat (requires your master passphrase). The switch can only be triggered by the absence of your heartbeat — not by any external action."
                />
              </div>
            </div>
          </section>
      </main>
    </>
  );
}
