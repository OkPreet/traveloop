'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./create.module.css";

const TRIP_TEMPLATES = [
  {
    title: "Golden Triangle India Tour",
    desc: "A classical heritage trail spanning New Delhi's Mughlai monuments, Agra's Taj Mahal, and Jaipur's royal palaces.",
    budget: 25000,
    tags: "🏛️ Heritage & Culture"
  },
  {
    title: "Goa Beach Getaway",
    desc: "A relaxing coastal journey exploring North Goa beach shacks, Old Goa Portuguese churches, and scuba diving watersports.",
    budget: 18000,
    tags: "🌴 Beaches & Leisure"
  },
  {
    title: "High Altitude Leh Ladakh Trek",
    desc: "An adventurous high-altitude journey visiting Pangong Lake, Nubra Valley sand dunes, and Khardung La motorable pass.",
    budget: 35000,
    tags: "🏔️ Mountain Adventure"
  },
  {
    title: "Kerala Backwaters & Tea Hills",
    desc: "A gorgeous scenic route through Munnar tea gardens, Alleppey houseboat cruises, and Fort Kochi heritage nets.",
    budget: 22000,
    tags: "🛶 Serene Nature"
  }
];

export default function CreateTripPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [totalBudget, setTotalBudget] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleApplyTemplate = (template: typeof TRIP_TEMPLATES[0]) => {
    setTitle(template.title);
    setDescription(template.desc);
    setTotalBudget(template.budget.toString());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title, 
          description, 
          startDate: startDate || null,
          endDate: endDate || null,
          totalBudget: totalBudget ? parseFloat(totalBudget) : 0,
        }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Failed to create trip");
        return;
      }

      // Route directly to itinerary builder wizard
      router.push(`/trips/${data.trip.id}/edit`);
    } catch (err) {
      setLoading(false);
      setError("Network or server failure. Please try again.");
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🇮🇳 Plan a New Adventure</h1>
          <p className="page-subtitle">Start by giving your trip a name or select a quick starter template below</p>
        </div>
        <Link href="/trips" className="btn btn-secondary">← Back to Trips</Link>
      </div>

      {/* Templates Section - Highly Reactive */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1rem" }}>✨ Choose a Quick Travel Template</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
          {TRIP_TEMPLATES.map((tpl, i) => (
            <div 
              key={i} 
              onClick={() => handleApplyTemplate(tpl)}
              style={{ 
                background: "var(--bg-card)", 
                border: "1px solid var(--border)", 
                borderRadius: "16px", 
                padding: "1.25rem", 
                cursor: "pointer", 
                transition: "all 0.25s ease",
                boxShadow: "var(--shadow-sm)"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--primary-light)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.transform = "none";
              }}
            >
              <span className="badge badge-primary" style={{ marginBottom: "0.5rem", fontSize: "0.7rem" }}>{tpl.tags}</span>
              <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "white", marginBottom: "0.375rem" }}>{tpl.title}</h4>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: "1.4", margin: "0.5rem 0" }}>{tpl.desc}</p>
              <div style={{ marginTop: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--success)" }}>₹{tpl.budget.toLocaleString("en-IN")}</span>
                <span style={{ fontSize: "0.75rem", color: "var(--primary-light)", fontWeight: 600 }}>Apply template →</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && (
            <div className={styles.errorAlert}>⚠️ {error}</div>
          )}

          <div className={styles.formSection}>
            <h2 className={styles.sectionTitle}>✈ Trip Details</h2>
            <div className="form-group">
              <label className="form-label">Trip Name *</label>
              <input
                id="create-trip-title"
                type="text"
                className="form-input"
                placeholder="e.g. My Amazing Goa Getaway"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                id="create-trip-description"
                className="form-textarea"
                placeholder="What is this trip about? Highlight spots, adventure goals, or travel vibes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <div className={`${styles.formSection} ${styles.dateRow}`}>
            <div className="form-group">
              <label className="form-label">📅 Start Date</label>
              <input id="create-trip-start" type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">📅 End Date</label>
              <input id="create-trip-end" type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} min={startDate} />
            </div>
          </div>

          <div className={styles.formSection}>
            <h2 className={styles.sectionTitle}>💰 Budget Overview</h2>
            <div className="form-group">
              <label className="form-label">Total Budget (Rupees ₹)</label>
              <input
                id="create-trip-budget"
                type="number"
                className="form-input"
                placeholder="e.g. 20000"
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                min="0"
                step="1"
              />
            </div>
          </div>

          <div className={styles.formActions}>
            <Link href="/trips" className="btn btn-secondary btn-lg">Cancel</Link>
            <button id="create-trip-submit" type="submit" className="btn btn-primary btn-lg" disabled={loading || !title}>
              {loading ? "Creating trip..." : "Create Trip & Build Itinerary →"}
            </button>
          </div>
        </form>

        {/* Preview card - Reactively updates */}
        {title && (
          <div className={styles.previewCard}>
            <h3 className={styles.previewLabel}>Preview</h3>
            <div className="card" style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "1.5rem", borderRadius: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                <span className="badge badge-primary">📅 upcoming</span>
                {totalBudget && <span style={{ color: "var(--success)", fontSize: "0.95rem", fontWeight: 800 }}>₹{parseInt(totalBudget).toLocaleString("en-IN")}</span>}
              </div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "white", marginBottom: "0.5rem" }}>{title}</h3>
              {description && <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: "1.5" }}>{description}</p>}
              {startDate && <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "1rem" }}>🗓 {startDate}{endDate ? ` → ${endDate}` : ""}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
