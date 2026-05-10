'use client';

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import styles from "./trips.module.css";

interface Trip {
  id: string;
  title: string;
  description: string;
  status: string;
  start_date: string;
  end_date: string;
  total_budget: number;
  city_names: string;
  created_at: string;
}

function TripCard({ trip, onDelete, onView }: { trip: Trip; onDelete: (id: string) => void; onView: (trip: Trip) => void }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Stop click from bubbling to card overview click
    if (!confirm(`Delete "${trip.title}"?`)) return;
    setDeleting(true);
    await fetch(`/api/trips/${trip.id}`, { method: "DELETE" });
    onDelete(trip.id);
  };

  return (
    <div className={styles.tripCard} id={`trip-${trip.id}`} onClick={() => onView(trip)} style={{ cursor: "pointer" }}>
      <div className={styles.tripCardInner}>
        <div className={styles.tripCardLeft}>
          <div className={styles.tripMeta}>
            {trip.start_date && (
              <span className={styles.tripDate}>🗓 {trip.start_date}{trip.end_date ? ` – ${trip.end_date}` : ""}</span>
            )}
            {trip.total_budget > 0 && (
              <span className={styles.tripBudget}>💰 ₹{trip.total_budget.toLocaleString("en-IN")}</span>
            )}
          </div>
          <h3 className={styles.tripTitle}>{trip.title}</h3>
          {trip.city_names && (
            <p className={styles.tripCities}>📍 {trip.city_names.split(",").filter(Boolean).slice(0, 4).join(" → ")}</p>
          )}
          {trip.description && (
            <p className={styles.tripDesc}>{trip.description.slice(0, 120)}{trip.description.length > 120 ? "…" : ""}</p>
          )}
          <span style={{ fontSize: "0.75rem", color: "var(--primary-light)", fontWeight: 600, display: "inline-block", marginTop: "0.5rem" }}>ℹ️ Click to read description & view summary</span>
        </div>
        <div className={styles.tripCardActions} onClick={e => e.stopPropagation()}>
          <Link href={`/trips/${trip.id}`} className="btn btn-primary btn-sm" id={`view-trip-${trip.id}`}>Build</Link>
          <Link href={`/trips/${trip.id}/edit`} className="btn btn-secondary btn-sm" id={`edit-trip-${trip.id}`}>Edit</Link>
          <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting} id={`delete-trip-${trip.id}`}>
            {deleting ? "…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [groupBy, setGroupBy] = useState("status");
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/trips");
    const data = await res.json();
    setTrips(data.trips || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchTrips(); }, [fetchTrips]);

  const filtered = trips
    .filter((t) => t.title.toLowerCase().includes(search.toLowerCase()) || (t.city_names || "").toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "date") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      if (sortBy === "name") return a.title.localeCompare(b.title);
      if (sortBy === "budget") return b.total_budget - a.total_budget;
      return 0;
    });

  const grouped = {
    ongoing: filtered.filter((t) => t.status === "ongoing"),
    upcoming: filtered.filter((t) => t.status === "upcoming"),
    completed: filtered.filter((t) => t.status === "completed"),
  };

  const handleDelete = (id: string) => setTrips((prev) => prev.filter((t) => t.id !== id));

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">My Trips</h1>
          <p className="page-subtitle">{trips.length} trip{trips.length !== 1 ? "s" : ""} planned</p>
        </div>
        <Link href="/trips/create" className="btn btn-primary" id="trips-create-btn">✈ Plan a Trip</Link>
      </div>

      {/* Controls bar — matches wireframe: Travelloop header + search + Group by / Filter / Sort */}
      <div className={styles.controlsBar}>
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <span>🔍</span>
          <input
            id="trips-search"
            placeholder="Search trips..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && <button onClick={() => setSearch("")} className="btn-ghost" style={{ padding: "0 4px" }}>✕</button>}
        </div>
        <div className="filter-controls">
          <select
            id="trips-group-by"
            className={styles.filterSelect}
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value)}
          >
            <option value="status">Group by Status</option>
            <option value="none">No grouping</option>
          </select>
          <select
            id="trips-sort"
            className={styles.filterSelect}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="date">Sort by Date</option>
            <option value="name">Sort by Name</option>
            <option value="budget">Sort by Budget</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className={styles.loadingGrid}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 120 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🗺️</div>
          <p className="empty-state-title">{search ? "No trips match your search" : "No trips yet"}</p>
          <p className="empty-state-text">Start planning your first adventure!</p>
          {!search && <Link href="/trips/create" className="btn btn-primary mt-2">+ Plan a Trip</Link>}
        </div>
      ) : groupBy === "status" ? (
        <>
          {(["ongoing", "upcoming", "completed"] as const).map((status) => {
            const group = grouped[status];
            if (group.length === 0) return null;
            return (
              <div key={status} className={styles.statusGroup}>
                <div className="status-section-title">
                  <span className={styles.statusDot} data-status={status} />
                  {status === "ongoing" ? "🚀 Ongoing" : status === "upcoming" ? "📅 Up-coming" : "✅ Completed"}
                  <span className={styles.groupCount}>{group.length}</span>
                </div>
                <div className={styles.tripList}>
                  {group.map((trip) => (
                    <TripCard key={trip.id} trip={trip} onDelete={handleDelete} onView={(t) => setSelectedTrip(t)} />
                  ))}
                </div>
              </div>
            );
          })}
        </>
      ) : (
        <div className={styles.tripList}>
          {filtered.map((trip) => (
            <TripCard key={trip.id} trip={trip} onDelete={handleDelete} onView={(t) => setSelectedTrip(t)} />
          ))}
        </div>
      )}

      {/* 📋 Pop-up Screen Modal for Trip Description & Details (No scrolling required!) */}
      {selectedTrip && (
        <div style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.8)",
          backdropFilter: "blur(12px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: "1.5rem",
          animation: "fadeIn 0.25s ease-out"
        }} onClick={() => setSelectedTrip(null)}>
          <div style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "24px",
            width: "100%",
            maxWidth: "600px",
            padding: "2rem",
            boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
            position: "relative",
            animation: "slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)"
          }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
              <div>
                <span className={`badge ${selectedTrip.status === "ongoing" ? "badge-success" : selectedTrip.status === "upcoming" ? "badge-primary" : "badge-muted"}`} style={{ marginBottom: "0.5rem" }}>
                  {selectedTrip.status === "ongoing" ? "🚀" : selectedTrip.status === "upcoming" ? "📅" : "✅"} {selectedTrip.status}
                </span>
                <h2 style={{ fontSize: "1.5rem", fontWeight: 900, color: "white", margin: 0 }}>{selectedTrip.title}</h2>
              </div>
              <button 
                onClick={() => setSelectedTrip(null)}
                style={{
                  background: "var(--bg-input)",
                  border: "1px solid var(--border)",
                  color: "var(--text-muted)",
                  fontSize: "1rem",
                  width: "36px", height: "36px",
                  borderRadius: "50%",
                  cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}
              >
                ✕
              </button>
            </div>

            {/* Quick stats badges */}
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
              {selectedTrip.start_date && (
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border)", borderRadius: "10px", padding: "0.5rem 0.85rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
                  🗓️ {selectedTrip.start_date} {selectedTrip.end_date ? `→ ${selectedTrip.end_date}` : ""}
                </div>
              )}
              {selectedTrip.total_budget > 0 && (
                <div style={{ background: "rgba(46, 204, 113, 0.1)", border: "1px solid rgba(46, 204, 113, 0.2)", borderRadius: "10px", padding: "0.5rem 0.85rem", fontSize: "0.8rem", color: "var(--success)", fontWeight: 700 }}>
                  💰 Est. Budget: ₹{selectedTrip.total_budget.toLocaleString("en-IN")}
                </div>
              )}
            </div>

            {/* Target Cities */}
            {selectedTrip.city_names && (
              <div style={{ marginBottom: "1.5rem" }}>
                <h4 style={{ fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)", marginBottom: "0.375rem" }}>📍 Route Cities</h4>
                <p style={{ color: "white", fontSize: "0.9rem", fontWeight: 700 }}>
                  {selectedTrip.city_names.split(",").filter(Boolean).join(" ➔ ")}
                </p>
              </div>
            )}

            {/* Description Container with Scrollbar ONLY inside if content is extremely long */}
            <div style={{ marginBottom: "2rem" }}>
              <h4 style={{ fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)", marginBottom: "0.5rem" }}>📄 Trip Description & Details</h4>
              <div style={{ 
                background: "var(--bg-input)", 
                border: "1px solid var(--border)", 
                borderRadius: "14px", 
                padding: "1.25rem", 
                color: "var(--text-secondary)", 
                fontSize: "0.9rem", 
                lineHeight: "1.6",
                maxHeight: "180px",
                overflowY: "auto"
              }}>
                {selectedTrip.description || <em style={{ color: "var(--text-muted)" }}>No description provided for this trip. Click edit below to add notes!</em>}
              </div>
            </div>

            {/* Actions Footer */}
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", flexWrap: "wrap" }}>
              <button className="btn btn-secondary" onClick={() => setSelectedTrip(null)}>Close</button>
              <Link href={`/trips/${selectedTrip.id}/edit`} className="btn btn-secondary">✏️ Edit Details</Link>
              <Link href={`/trips/${selectedTrip.id}`} className="btn btn-primary">✈️ Open Itinerary Builder</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
