'use client';

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "../login/auth.module.css";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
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
    <div className={styles.authPage} style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      {/* Centered Single Panel Admin Login Box */}
      <div className={styles.formPanel} style={{ flex: "1", display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}>
        <div className={styles.formBox} style={{ width: "100%", maxWidth: "440px", padding: "2.5rem 3rem", borderColor: "rgba(255,107,107,0.2)" }}>
          
          {/* Central Admin Logo & Branding inside the Form Box */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "2rem", textAlign: "center" }}>
            <div style={{ 
              width: "54px", 
              height: "54px", 
              background: "linear-gradient(135deg, #FF6B6B, #FF8E8E)", 
              borderRadius: "14px", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center", 
              fontSize: "1.6rem", 
              color: "white", 
              boxShadow: "0 0 30px rgba(255,107,107,0.4)",
              marginBottom: "1rem"
            }}>
              ⚙️
            </div>
            <h1 style={{ 
              fontFamily: "'Poppins', sans-serif", 
              fontSize: "1.75rem", 
              fontWeight: 800, 
              letterSpacing: "-0.02em", 
              background: "linear-gradient(135deg, #FF6B6B, #a855f7)", 
              WebkitBackgroundClip: "text", 
              WebkitTextFillColor: "transparent",
              backgroundClip: "text"
            }}>
              Console Admin
            </h1>
            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.825rem", marginTop: "0.25rem" }}>
              Restricted Access — Administrators Only
            </p>
          </div>

          <h2 className={styles.formTitle} style={{ fontSize: "1.5rem", fontWeight: 700, textAlign: "center", marginBottom: "0.25rem" }}>
            Admin Portal Access
          </h2>
          <p className={styles.formSubtitle} style={{ textAlign: "center", marginBottom: "2rem", color: "rgba(255,255,255,0.4)" }}>
            Credentials required to access diagnostic parameters
          </p>

          {error && (
            <div className={styles.errorAlert} style={{ background: "rgba(255,107,107,0.1)", border: "1px solid rgba(255,107,107,0.3)", color: "#FF6B6B" }}>
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className="form-group">
              <label className="form-label" style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.85rem" }}>Admin Email</label>
              <input
                id="admin-email"
                type="email"
                className="form-input"
                placeholder="admin@traveloop.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.85rem" }}>Password</label>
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
            <span>Diagnostic Demo Credentials</span>
          </div>

          <div style={{ padding: "0.85rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", fontSize: "0.75rem", color: "rgba(255,255,255,0.4)", textAlign: "center", lineHeight: "1.4" }}>
            Admin: <strong style={{ color: "rgba(255,255,255,0.8)" }}>admin@traveloop.com</strong><br />
            Pass: <strong style={{ color: "rgba(255,255,255,0.8)" }}>admin123</strong>
          </div>

          <p className={styles.switchText} style={{ marginTop: "2rem", fontSize: "0.85rem" }}>
            Not an administrator?{" "}
            <Link href="/login" className={styles.switchLink} style={{ color: "var(--primary-light)" }}>Back to User Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
