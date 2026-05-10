import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Database from "better-sqlite3";
import path from "path";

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

export default async function AdminPage() {
  const session = await auth();
  if (!session || (session.user as { role?: string }).role !== "admin") redirect("/dashboard");

  const sqlite = new Database(DB_PATH);
  const stats = {
    totalUsers: (sqlite.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number }).c,
    totalTrips: (sqlite.prepare("SELECT COUNT(*) as c FROM trips").get() as { c: number }).c,
    totalCities: (sqlite.prepare("SELECT COUNT(*) as c FROM cities").get() as { c: number }).c,
    totalActivities: (sqlite.prepare("SELECT COUNT(*) as c FROM activities").get() as { c: number }).c,
    ongoing: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE status='ongoing'").get() as { c: number }).c,
    upcoming: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE status='upcoming'").get() as { c: number }).c,
    completed: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE status='completed'").get() as { c: number }).c,
  };

  const popularCities = sqlite.prepare(`
    SELECT c.name, c.country, c.popularity_score, COUNT(s.id) as trip_count
    FROM cities c LEFT JOIN stops s ON s.city_id = c.id
    GROUP BY c.id ORDER BY trip_count DESC, c.popularity_score DESC LIMIT 8
  `).all() as Array<{ name: string; country: string; popularity_score: number; trip_count: number }>;

  const recentUsers = sqlite.prepare("SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 8").all() as Array<{ id: string; name: string; email: string; role: string; created_at: string }>;

  const recentTrips = sqlite.prepare(`
    SELECT t.*, u.name as user_name FROM trips t
    LEFT JOIN users u ON u.id = t.user_id ORDER BY t.created_at DESC LIMIT 8
  `).all() as Array<{ id: string; title: string; status: string; user_name: string; created_at: string }>;

  sqlite.close();

  const statCards = [
    { label: "Total Users", value: stats.totalUsers, icon: "👥" },
    { label: "Total Trips", value: stats.totalTrips, icon: "🗺️" },
    { label: "Cities", value: stats.totalCities, icon: "🌍" },
    { label: "Activities", value: stats.totalActivities, icon: "🎯" },
    { label: "Ongoing", value: stats.ongoing, icon: "🚀" },
    { label: "Upcoming", value: stats.upcoming, icon: "📅" },
    { label: "Completed", value: stats.completed, icon: "✅" },
  ];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">⚙️ Admin Dashboard</h1><p className="page-subtitle">Platform analytics and management</p></div>
      </div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
        {statCards.map((s) => (
          <div key={s.label} className="card" style={{ textAlign: "center", padding: "1rem" }}>
            <div style={{ fontSize: "1.5rem", marginBottom: "0.25rem" }}>{s.icon}</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, background: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{s.value}</div>
            <div className="text-xs text-muted" style={{ wordBreak: "break-word" }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.25rem", marginBottom: "1.5rem" }}>
        {/* Popular cities */}
        <div className="card-flat">
          <h3 style={{ fontWeight: 700, marginBottom: "1rem", fontSize: "0.95rem" }}>🌍 Popular Cities</h3>
          {popularCities.map((city, i) => (
            <div key={city.name} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.625rem 0", borderBottom: "1px solid var(--border)" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "0.8rem", width: 20, textAlign: "center", fontWeight: 600 }}>#{i+1}</span>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: "0.875rem" }}>{city.name}</p>
                <p className="text-xs text-muted">{city.country}</p>
              </div>
              <span className="badge badge-primary">{city.trip_count} trips</span>
            </div>
          ))}
        </div>

        {/* Recent users */}
        <div className="card-flat">
          <h3 style={{ fontWeight: 700, marginBottom: "1rem", fontSize: "0.95rem" }}>👥 Recent Users</h3>
          {recentUsers.map((user) => (
            <div key={user.id} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.625rem 0", borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--gradient-primary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.875rem", fontWeight: 700, color: "white", flexShrink: 0 }}>
                {user.name?.[0]?.toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, fontSize: "0.875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</p>
                <p className="text-xs text-muted">{user.email}</p>
              </div>
              <span className={`badge ${user.role === "admin" ? "badge-primary" : "badge-muted"}`}>{user.role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent trips */}
      <div className="card-flat">
        <h3 style={{ fontWeight: 700, marginBottom: "1rem", fontSize: "0.95rem" }}>🗺️ Recent Trips</h3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
                {["Trip", "User", "Status", "Created"].map((h) => (
                  <th key={h} style={{ padding: "0.5rem 0.75rem", fontSize: "0.75rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {recentTrips.map((trip) => (
                <tr key={trip.id} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "0.75rem", fontWeight: 600, fontSize: "0.875rem" }}>{trip.title}</td>
                  <td style={{ padding: "0.75rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>{trip.user_name}</td>
                  <td style={{ padding: "0.75rem" }}>
                    <span className={`badge ${trip.status === "ongoing" ? "badge-success" : trip.status === "upcoming" ? "badge-primary" : "badge-muted"}`}>{trip.status}</span>
                  </td>
                  <td style={{ padding: "0.75rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>{new Date(trip.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
