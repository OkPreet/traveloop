import Database from "better-sqlite3";
import path from "path";
import { notFound } from "next/navigation";
import Link from "next/link";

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

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sqlite = new Database(DB_PATH);

  const share = sqlite.prepare("SELECT * FROM public_shares WHERE share_token = ?").get(token) as { trip_id: string } | undefined;
  if (!share) { sqlite.close(); notFound(); }

  const trip = sqlite.prepare("SELECT t.*, u.name as owner_name FROM trips t LEFT JOIN users u ON u.id = t.user_id WHERE t.id = ?").get(share.trip_id) as {
    id: string; title: string; description: string; status: string;
    start_date: string; end_date: string; total_budget: number; owner_name: string;
  };

  const stops = sqlite.prepare(`
    SELECT s.*, c.name as city_name, c.country, c.image_url as city_image
    FROM stops s LEFT JOIN cities c ON c.id = s.city_id
    WHERE s.trip_id = ? ORDER BY s.day_number, s.order_index
  `).all(share.trip_id) as Array<{ id: string; city_name: string; country: string; city_image: string; day_number: number; notes: string }>;

  const days = Array.from(new Set(stops.map((s) => s.day_number))).sort((a, b) => a - b);
  sqlite.close();

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text-primary)" }}>
      {/* Public header */}
      <header style={{ background: "var(--bg-secondary)", borderBottom: "1px solid var(--border)", padding: "1rem 2rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: 32, height: 32, borderRadius: "var(--radius-md)", background: "var(--gradient-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>✈</div>
          <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: "1.1rem", background: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Traveloop</span>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <span className="badge badge-primary">📤 Public Itinerary</span>
          <Link href="/login" className="btn btn-primary btn-sm">Plan Your Own →</Link>
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "2rem" }}>
        {/* Trip info */}
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "2rem", fontWeight: 800, marginBottom: "0.5rem" }}>{trip.title}</h1>
          <p style={{ color: "var(--text-muted)", marginBottom: "0.75rem" }}>Shared by <strong style={{ color: "var(--text-secondary)" }}>{trip.owner_name}</strong></p>
          {trip.description && <p style={{ color: "var(--text-secondary)", lineHeight: 1.7, marginBottom: "1rem" }}>{trip.description}</p>}
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", fontSize: "0.875rem", color: "var(--text-muted)" }}>
            {trip.start_date && <span>🗓 {trip.start_date}{trip.end_date ? ` → ${trip.end_date}` : ""}</span>}
            <span>📍 {new Set(stops.map((s) => s.city_name).filter(Boolean)).size} cities</span>
            <span>🛑 {stops.length} stops</span>
          </div>
        </div>

        {/* Itinerary */}
        {days.map((day) => {
          const dayStops = stops.filter((s) => s.day_number === day);
          return (
            <div key={day} style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
                <span style={{ background: "var(--gradient-primary)", color: "white", padding: "0.375rem 0.875rem", borderRadius: "9999px", fontSize: "0.8rem", fontWeight: 700 }}>Day {day}</span>
                <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
              </div>
              {dayStops.map((stop) => (
                <div key={stop.id} className="card" style={{ marginBottom: "0.75rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    {stop.city_image && <img src={stop.city_image} alt={stop.city_name} style={{ width: 48, height: 48, borderRadius: "var(--radius-md)", objectFit: "cover" }} />}
                    <div>
                      <h3 style={{ fontWeight: 700 }}>{stop.city_name || "City"}</h3>
                      <p className="text-xs text-muted">{stop.country}</p>
                    </div>
                  </div>
                  {stop.notes && <p style={{ marginTop: "0.75rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>{stop.notes}</p>}
                </div>
              ))}
            </div>
          );
        })}

        <div style={{ textAlign: "center", padding: "2rem", borderTop: "1px solid var(--border)", marginTop: "2rem" }}>
          <p style={{ color: "var(--text-muted)", marginBottom: "1rem" }}>Inspired by this trip? Plan your own!</p>
          <Link href="/signup" className="btn btn-primary btn-lg">Get Started Free →</Link>
        </div>
      </div>
    </div>
  );
}
