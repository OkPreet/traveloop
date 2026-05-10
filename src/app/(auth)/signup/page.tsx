'use client';

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "../login/auth.module.css";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Registration failed");
      setLoading(false);
      return;
    }

    await signIn("credentials", { email, password, redirect: false });
    router.push("/dashboard");
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.heroPanel}>
        <div className={styles.heroContent}>
          <div className={styles.heroLogo}>
            <div className={styles.heroLogoIcon}>✈</div>
            <span className={styles.heroLogoText}>Traveloop</span>
          </div>
          <h1 className={styles.heroTitle}>
            Plan trips<br />
            <span className="gradient-text">like a pro</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Join thousands of travelers building unforgettable multi-city itineraries with smart budgeting and activity discovery.
          </p>
          <div className={styles.featureList}>
            {["✈️ Multi-city itinerary builder", "💰 Real-time budget tracking", "🌍 30+ world-class cities", "📤 Share trips publicly"].map((f) => (
              <div key={f} className={styles.featureItem}>{f}</div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.formPanel}>
        <div className={styles.formBox}>
          <h2 className={styles.formTitle}>Create your account</h2>
          <p className={styles.formSubtitle}>Start planning your dream trips today</p>

          {error && (
            <div className={styles.errorAlert}>
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input id="signup-name" type="text" className="form-input" placeholder="Alex Wanderer" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Email address</label>
              <input id="signup-email" type="email" className="form-input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input id="signup-password" type="password" className="form-input" placeholder="Min. 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            </div>
            <button id="signup-submit" type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
              {loading ? "Creating account..." : "Create account →"}
            </button>
          </form>

          <p className={styles.switchText}>
            Already have an account?{" "}
            <Link href="/login" className={styles.switchLink}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
