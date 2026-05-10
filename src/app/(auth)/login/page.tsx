'use client';

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./auth.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);
    if (res?.error) {
      setError("Invalid credentials. Try demo@traveloop.com / password123");
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className={styles.authPage} style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
      {/* Centered Single Panel Login Box */}
      <div className={styles.formPanel} style={{ flex: "1", display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}>
        <div className={styles.formBox} style={{ width: "100%", maxWidth: "440px", padding: "2.5rem 3rem" }}>
          
          {/* Central Logo & Branding inside the Form Box */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "2rem", textAlign: "center" }}>
            <div style={{ 
              width: "54px", 
              height: "54px", 
              background: "var(--gradient-primary)", 
              borderRadius: "14px", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center", 
              fontSize: "1.6rem", 
              color: "white", 
              boxShadow: "0 0 30px rgba(108, 99, 255, 0.4)",
              marginBottom: "1rem"
            }}>
              ✈
            </div>
            <h1 style={{ 
              fontFamily: "'Poppins', sans-serif", 
              fontSize: "1.75rem", 
              fontWeight: 800, 
              letterSpacing: "-0.02em", 
              background: "var(--gradient-primary)", 
              WebkitBackgroundClip: "text", 
              WebkitTextFillColor: "transparent",
              backgroundClip: "text"
            }}>
              Traveloop
            </h1>
            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.825rem", marginTop: "0.25rem" }}>
              Incredible India, made seamless.
            </p>
          </div>

          <h2 className={styles.formTitle} style={{ fontSize: "1.5rem", fontWeight: 700, textAlign: "center", marginBottom: "0.25rem" }}>
            Welcome Back
          </h2>
          <p className={styles.formSubtitle} style={{ textAlign: "center", marginBottom: "2rem", color: "rgba(255,255,255,0.4)" }}>
            Sign in to access your Indian travel itineraries
          </p>

          {error && (
            <div className={styles.errorAlert}>
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className="form-group">
              <label className="form-label" style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.85rem" }}>Email Address</label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.85rem" }}>Password</label>
              <input
                id="login-password"
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "white" }}
              />
            </div>

            <button
              id="login-submit"
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
              style={{ marginTop: "0.5rem" }}
            >
              {loading ? "Signing in..." : "Sign in →"}
            </button>
          </form>

          <div className={styles.dividerText}>
            <span>or try the demo account</span>
          </div>

          <button
            id="demo-login"
            className={`btn btn-secondary w-full ${styles.demoBtn}`}
            onClick={() => { setEmail("demo@traveloop.com"); setPassword("password123"); }}
            style={{ marginBottom: "1.5rem" }}
          >
            🎯 Fill Demo Credentials
          </button>

          <p className={styles.switchText} style={{ fontSize: "0.85rem" }}>
            Don&apos;t have an account?{" "}
            <Link href="/signup" className={styles.switchLink}>Create one free</Link>
          </p>

          <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.08)", textAlign: "center" }}>
            <Link href="/admin-login" style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.4)", display: "inline-flex", alignItems: "center", gap: "0.375rem" }} id="admin-portal-link">
              ⚙️ Admin Portal Access
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
