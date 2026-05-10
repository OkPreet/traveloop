'use client';

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "../login/auth.module.css";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("admin@traveloop.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) { 
      setError("Invalid admin credentials"); 
      setLoading(false); 
      return; 
    }
    router.push("/admin");
  };

  return (
    <div className={styles.authPage}>
      {/* Left panel - Branding & Admin Guidelines */}
      <div className={styles.heroPanel}>
        <div className={styles.heroContent}>
          <div className={styles.heroLogo}>
            <div className={styles.heroLogoIcon} style={{ background: "linear-gradient(135deg, #FF6B6B, #FF8E8E)", boxShadow: "0 0 25px rgba(255,107,107,0.4)" }}>⚙️</div>
            <span className={styles.heroLogoText} style={{ background: "linear-gradient(135deg, #FF6B6B, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Admin Portal</span>
          </div>
          <h1 className={styles.heroTitle}>
            Traveloop<br />
            <span className="gradient-text" style={{ background: "linear-gradient(135deg, #FF6B6B, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Console Admin.</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Oversee user itineraries, inspect platform database health, track seed data, monitor recent registered users, and audit travel cost reports from our central admin cluster.
          </p>
          <div className={styles.heroStats}>
            <div className={styles.heroStat}><span className={styles.heroStatNum} style={{ background: "linear-gradient(135deg, #FF6B6B, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Cluster</span><span>Active</span></div>
            <div className={styles.heroStat}><span className={styles.heroStatNum} style={{ background: "linear-gradient(135deg, #FF6B6B, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>V2</span><span>Engine</span></div>
            <div className={styles.heroStat}><span className={styles.heroStatNum} style={{ background: "linear-gradient(135deg, #FF6B6B, #a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>SSL</span><span>Secure</span></div>
          </div>
        </div>
        <div className={styles.heroImageGrid}>
          {["🔑", "⚙️", "📊", "📁", "🔒", "⚡"].map((emoji, i) => (
            <div key={i} className={styles.heroImageCard} style={{ animationDelay: `${i * 0.1}s` }}>
              <span>{emoji}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel - Form Box */}
      <div className={styles.formPanel}>
        <div className={styles.formBox} style={{ borderColor: "rgba(255,107,107,0.2)" }}>
          <h2 className={styles.formTitle}>Admin Login</h2>
          <p className={styles.formSubtitle} style={{ marginBottom: "1.5rem" }}>Credentials required to access console diagnostics</p>

          <div style={{ background: "rgba(255,107,107,0.08)", border: "1px solid rgba(255,107,107,0.2)", borderRadius: "12px", padding: "0.75rem 1rem", marginBottom: "1.5rem", fontSize: "0.8rem", color: "#FF6B6B" }}>
            🔒 Restricted Access — System Administrators Only
          </div>

          {error && (
            <div className={styles.errorAlert} style={{ background: "rgba(255,107,107,0.1)", border: "1px solid rgba(255,107,107,0.3)", color: "#FF6B6B" }}>
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className="form-group">
              <label className="form-label" style={{ color: "rgba(255,255,255,0.7)" }}>Admin Email</label>
              <input
                id="admin-email"
                type="email"
                className="form-input"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ color: "rgba(255,255,255,0.7)" }}>Password</label>
              <input
                id="admin-password"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
              />
            </div>

            <button
              id="admin-login-btn"
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
              style={{ marginTop: "0.5rem", background: "linear-gradient(135deg, #FF6B6B, #a855f7)", boxShadow: "0 4px 20px rgba(255,107,107,0.4)" }}
            >
              {loading ? "Verifying Token..." : "Access Admin Console →"}
            </button>
          </form>

          <div className={styles.dividerText}>
            <span>Diagnostic Demo Accounts</span>
          </div>

          <div style={{ padding: "0.85rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", fontSize: "0.75rem", color: "rgba(255,255,255,0.4)", textAlign: "center", lineHeight: "1.4" }}>
            Demo: <strong style={{ color: "rgba(255,255,255,0.8)" }}>admin@traveloop.com</strong><br />
            Pass: <strong style={{ color: "rgba(255,255,255,0.8)" }}>admin123</strong>
          </div>

          <p className={styles.switchText} style={{ marginTop: "2rem" }}>
            Not an administrator?{" "}
            <Link href="/login" className={styles.switchLink} style={{ color: "var(--primary-light)" }}>Back to User Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
