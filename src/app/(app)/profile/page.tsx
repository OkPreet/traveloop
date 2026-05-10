import { auth } from "@/lib/auth";
import Database from "better-sqlite3";
import path from "path";
import Link from "next/link";
import { redirect } from "next/navigation";

const DB_PATH = (() => {
  const path = require("path");
  const fs = require("fs");
  const orig = path.join(process.cwd(), "travelloop.db");
  if (process.env.VERCEL) {
    const temp = "/tmp/travelloop.db";
    if (!fs.existsSync(temp) && fs.existsSync(orig)) {
      try { fs.copyFileSync(orig, temp); } catch (e) {}
    }
    return temp;
  }
  return orig;
})();

export default async function ProfilePage() {
  const session = await auth();
  if (!session || !session.user) {
    redirect("/login");
  }

  const sqlite = new Database(DB_PATH);

  const user = sqlite.prepare("SELECT id, name, email, image, role, created_at FROM users WHERE id = ?").get(session.user.id!) as {
    id: string; name: string; email: string; image: string; role: string; created_at: string;
  };

  const preplanned = sqlite.prepare(`
    SELECT t.*, GROUP_CONCAT(DISTINCT c.name) as city_names FROM trips t
    LEFT JOIN stops s ON s.trip_id = t.id LEFT JOIN cities c ON c.id = s.city_id
    WHERE t.user_id = ? AND t.status = 'upcoming' GROUP BY t.id LIMIT 6
  `).all(session.user.id!) as Array<{ id: string; title: string; city_names: string; start_date: string }>;

  const previous = sqlite.prepare(`
    SELECT t.*, GROUP_CONCAT(DISTINCT c.name) as city_names FROM trips t
    LEFT JOIN stops s ON s.trip_id = t.id LEFT JOIN cities c ON c.id = s.city_id
    WHERE t.user_id = ? AND t.status = 'completed' GROUP BY t.id LIMIT 6
  `).all(session.user.id!) as Array<{ id: string; title: string; city_names: string; start_date: string }>;

  const stats = {
    total: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE user_id = ?").get(session.user.id!) as { c: number }).c,
    completed: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE user_id = ? AND status = 'completed'").get(session.user.id!) as { c: number }).c,
    cities: (sqlite.prepare("SELECT COUNT(DISTINCT s.city_id) as c FROM stops s JOIN trips t ON t.id = s.trip_id WHERE t.user_id = ?").get(session.user.id!) as { c: number }).c,
  };

  sqlite.close();

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-title">👤 Profile & Settings</h1>
      </div>

      {/* User profile card — matches wireframe: avatar circle + details + edit */}
      <div className="card mb-2" style={{ display: "flex", alignItems: "center", gap: "2rem", flexWrap: "wrap" }}>
        <div style={{ width: 100, height: 100, borderRadius: "50%", background: "var(--gradient-primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2.5rem", fontWeight: 700, color: "white", flexShrink: 0, overflow: "hidden", boxShadow: "var(--shadow-primary)" }}>
          {user.image ? <img src={user.image} alt={user.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : user.name?.[0]?.toUpperCase()}
        </div>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontWeight: 700, marginBottom: "0.25rem" }}>{user.name}</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "0.75rem" }}>{user.email}</p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <span className="badge badge-primary">{user.role === "admin" ? "⚙ Admin" : "✈ Traveler"}</span>
            <span className="badge badge-muted">Joined {new Date(user.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", textAlign: "right" }}>
          {[{ label: "Total Trips", value: stats.total }, { label: "Completed", value: stats.completed }, { label: "Cities Visited", value: stats.cities }].map((s) => (
            <div key={s.label}>
              <span style={{ fontSize: "1.5rem", fontWeight: 800, background: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{s.value}</span>
              <span className="text-xs text-muted" style={{ marginLeft: "0.375rem" }}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Preplanned Trips — matches wireframe grid with View buttons */}
      <section style={{ marginBottom: "2rem" }}>
        <div className="status-section-title">📅 Preplanned Trips</div>
        {preplanned.length === 0 ? (
          <p className="text-sm text-muted">No upcoming trips. <Link href="/trips/create" style={{ color: "var(--primary-light)" }}>Plan one →</Link></p>
        ) : (
          <div className="grid-cols-3">
            {preplanned.map((trip) => (
              <div key={trip.id} className="card" id={`preplanned-${trip.id}`}>
                <h3 style={{ fontWeight: 600, fontSize: "0.95rem", marginBottom: "0.375rem" }}>{trip.title}</h3>
                {trip.city_names && <p className="text-xs text-muted">📍 {trip.city_names.split(",").slice(0, 2).join(", ")}</p>}
                {trip.start_date && <p className="text-xs text-muted">🗓 {trip.start_date}</p>}
                <Link href={`/trips/${trip.id}`} className="btn btn-secondary btn-sm mt-1" id={`view-preplanned-${trip.id}`}>View</Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Previous Trips */}
      <section style={{ marginBottom: "2rem" }}>
        <div className="status-section-title">✅ Previous Trips</div>
        {previous.length === 0 ? (
          <p className="text-sm text-muted">No completed trips yet.</p>
        ) : (
          <div className="grid-cols-3">
            {previous.map((trip) => (
              <div key={trip.id} className="card" id={`prev-${trip.id}`}>
                <h3 style={{ fontWeight: 600, fontSize: "0.95rem", marginBottom: "0.375rem" }}>{trip.title}</h3>
                {trip.city_names && <p className="text-xs text-muted">📍 {trip.city_names.split(",").slice(0, 2).join(", ")}</p>}
                <Link href={`/trips/${trip.id}`} className="btn btn-secondary btn-sm mt-1" id={`view-prev-${trip.id}`}>View</Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
