"use client";

import Link from "next/link";
import { useState } from "react";

export default function Integrations() {
  const [googleConnected, setGoogleConnected] = useState(false);
  const [twitterConnected, setTwitterConnected] = useState(false);

  const connectService = (service: string, setter: any) => {
    // Simulated OAuth flow
    const popup = window.open("", "_blank", "width=500,height=600");
    if (popup) {
      popup.document.write(`
        <div style="font-family: sans-serif; padding: 40px; text-align: center;">
          <h2>Connect ${service}</h2>
          <p>Dead Man's Switch is requesting full delete/write permissions to your account.</p>
          <p><strong>This cannot be undone once executed.</strong></p>
          <button style="background: red; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer;" onclick="window.close()">AUTHORIZE</button>
        </div>
      `);
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          setter(true);
        }
      }, 500);
    }
  };

  return (
    <>
      <header className="nav">
        <Link href="/" className="font-display" style={{ fontSize: "20px" }}>
          DEAD MAN'S SWITCH
        </Link>
        <Link href="/dashboard" className="btn btn-ghost-light">BACK TO DASHBOARD</Link>
      </header>
      
      <main style={{ padding: "120px 20px", background: "var(--color-midnight-screen)", minHeight: "100vh", color: "white" }}>
        <div className="container" style={{ maxWidth: "600px" }}>
          <h1 className="text-heading-lg" style={{ marginBottom: "10px" }}>OAUTH INTEGRATIONS</h1>
          <p style={{ color: "var(--color-subtle-gray)", marginBottom: "40px" }}>
            The Daemon is fully weaponized. Connect external APIs to grant the system the necessary permissions to execute your Cloud Purge and Credential Scramble protocols.
          </p>

          <div style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", padding: "20px", marginBottom: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 className="text-heading">GITHUB (CLOUD PURGE)</h3>
                <p style={{ fontSize: "12px", color: "var(--color-subtle-gray)", marginTop: "5px" }}>The Daemon already has your GitHub Token. When CLOUD_PURGE triggers, it will execute an API DELETE request to obliterate the specified repository or gist target.</p>
              </div>
              <button className="btn btn-ghost-light" style={{ color: "var(--color-ghost-gray)", cursor: "default" }}>CONNECTED</button>
            </div>
          </div>

          <div style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", padding: "20px", marginBottom: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 className="text-heading">EXTERNAL WEBHOOK (SCRAMBLE)</h3>
                <p style={{ fontSize: "12px", color: "var(--color-subtle-gray)", marginTop: "5px" }}>Instead of a simulated X integration, input a live Webhook URL (e.g. Zapier, webhook.site) as the target. The Daemon will execute a real HTTP POST payload to trigger external actions.</p>
              </div>
              <button className="btn btn-ghost-light" style={{ color: "var(--color-ghost-gray)", cursor: "default" }}>READY</button>
            </div>
          </div>

        </div>
      </main>
    </>
  );
}
