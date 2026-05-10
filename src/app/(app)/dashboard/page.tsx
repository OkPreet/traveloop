import fs from "fs";
import { auth } from "@/lib/auth";
import Database from "better-sqlite3";
import path from "path";
import Link from "next/link";
import { redirect } from "next/navigation";
import styles from "./dashboard.module.css";
import IndianFlag from "@/components/IndianFlag";

const DB_PATH = (() => {
  const orig = path.join(process.cwd(), "travelloop.db");
  if (process.env.VERCEL) {
    const temp = "/tmp/travelloop.db";
    if (fs.existsSync(orig)) {
      if (!fs.existsSync(temp)) {
        try { fs.copyFileSync(orig, temp); } catch (e) {}
      }
    }
    return temp;
  }
  return orig;
})();

async function getDashboardData(userId: string) {
  const sqlite = new Database(DB_PATH);

  const recentTrips = sqlite.prepare(`
    SELECT t.*, GROUP_CONCAT(DISTINCT c.name) as city_names
    FROM trips t
    LEFT JOIN stops s ON s.trip_id = t.id
    LEFT JOIN cities c ON c.id = s.city_id
    WHERE t.user_id = ?
    GROUP BY t.id
    ORDER BY t.updated_at DESC
    LIMIT 6
  `).all(userId) as Array<{
    id: string; title: string; description: string; status: string;
    start_date: string; end_date: string; total_budget: number;
    city_names: string; cover_image: string;
  }>;

  const topCities = sqlite.prepare(`
    SELECT * FROM cities WHERE country = 'India' ORDER BY popularity_score DESC LIMIT 8
  `).all() as Array<{ id: string; name: string; country: string; image_url: string; cost_index: number; popularity_score: number }>;

  const stats = {
    total: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE user_id = ?").get(userId) as { c: number }).c,
    ongoing: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE user_id = ? AND status = 'ongoing'").get(userId) as { c: number }).c,
    upcoming: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE user_id = ? AND status = 'upcoming'").get(userId) as { c: number }).c,
    completed: (sqlite.prepare("SELECT COUNT(*) as c FROM trips WHERE user_id = ? AND status = 'completed'").get(userId) as { c: number }).c,
  };

  sqlite.close();
  return { recentTrips, topCities, stats };
}

function statusColor(status: string) {
  if (status === "ongoing") return "badge-success";
  if (status === "upcoming") return "badge-primary";
  return "badge-muted";
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session || !session.user) {
    redirect("/login");
  }

  const { recentTrips, topCities, stats } = await getDashboardData(session.user.id!);
  const firstName = session.user.name?.split(" ")[0] || "Traveler";

  return (
    <div className="fade-in">
      {/* Header */}
      <div className={styles.welcomeHeader}>
        <div>
          <h1 className={styles.welcomeTitle}>
            Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {firstName} 👋
          </h1>
          <p className="page-subtitle">Ready for your next India adventure?</p>
        </div>
        <Link href="/trips/create" className="btn btn-primary btn-lg" id="dashboard-plan-trip">
          ✈ Plan a Trip
        </Link>
      </div>

      {/* Stats row */}
      <div className={styles.statsGrid}>
        {[
          { label: "Total Trips", value: stats.total, icon: "🗺️", color: "primary" },
          { label: "Ongoing", value: stats.ongoing, icon: "🚀", color: "success" },
          { label: "Upcoming", value: stats.upcoming, icon: "📅", color: "warning" },
          { label: "Completed", value: stats.completed, icon: "✅", color: "accent" },
        ].map((stat) => (
          <div key={stat.label} className={`${styles.statCard} card`}>
            <div className={styles.statIcon}>{stat.icon}</div>
            <div className={styles.statValue}>{stat.value}</div>
            <div className={styles.statLabel}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Banner / Hero */}
      <div className={styles.bannerSection}>
        <div className={styles.bannerContent}>
          <h2 className={styles.bannerTitle}>Explore Incredible India</h2>
          <p className={styles.bannerText}>15+ curated destinations across India. Infinite possibilities.</p>
          <div className={styles.bannerActions}>
            <Link href="/cities" className="btn btn-primary" id="dashboard-explore-cities" style={{ display: "inline-flex", alignItems: "center" }}><IndianFlag size={18} /> Explore Cities</Link>
            <Link href="/activities" className="btn btn-secondary" id="dashboard-browse-activities">🎯 Browse Activities</Link>
          </div>
        </div>
        <div className={styles.bannerEmojis}>
          {["🕌", "🏔️", "🌊", "🌴", "🛕", "🍛", "🐅", "🌅"].map((e, i) => (
            <span key={i} className={styles.bannerEmoji} style={{ animationDelay: `${i * 0.2}s` }}>{e}</span>
          ))}
        </div>
      </div>

      {/* Top Regional Selections */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle} style={{ display: "flex", alignItems: "center" }}><IndianFlag size={24} /> Top Regional Selections</h2>
          <Link href="/cities" className="btn btn-ghost btn-sm">View all →</Link>
        </div>
        <div className={`${styles.cityGrid}`}>
          {topCities.map((city) => (
            <Link key={city.id} href={`/cities?highlight=${city.id}`} className={styles.cityCard} id={`city-card-${city.id}`}>
              <div className={styles.cityImageWrap}>
                {city.image_url ? (
                  <img src={city.image_url} alt={city.name} className={styles.cityImage} />
                ) : (
                  <div className={styles.cityImagePlaceholder}>🇮🇳</div>
                )}
                <div className={styles.cityOverlay}>
                  <span className={`badge badge-primary ${styles.cityCostBadge}`}>
                    {city.cost_index <= 0.5 ? "💚 Budget" : city.cost_index <= 0.8 ? "💛 Mid-range" : "💎 Premium"}
                  </span>
                </div>
              </div>
              <div className={styles.cityInfo}>
                <h3 className={styles.cityName}>{city.name}</h3>
                <p className={styles.cityCountry}>{city.country}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Previous Trips */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>🗺️ My Trips</h2>
          <Link href="/trips" className="btn btn-ghost btn-sm">View all →</Link>
        </div>

        {recentTrips.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✈️</div>
            <p className="empty-state-title">No trips yet</p>
            <p className="empty-state-text">Start planning your first adventure!</p>
            <Link href="/trips/create" className="btn btn-primary mt-2">+ Plan a Trip</Link>
          </div>
        ) : (
          <div className={styles.tripGrid}>
            {recentTrips.map((trip) => (
              <Link key={trip.id} href={`/trips/${trip.id}`} className={styles.tripCard} id={`trip-card-${trip.id}`}>
                <div className={styles.tripCardHeader}>
                  <span className={`badge ${statusColor(trip.status)}`}>
                    {trip.status === "ongoing" ? "🚀" : trip.status === "upcoming" ? "📅" : "✅"} {trip.status}
                  </span>
                  {trip.total_budget > 0 && (
                    <span className={styles.tripBudget}>₹{trip.total_budget.toLocaleString("en-IN")}</span>
                  )}
                </div>
                <h3 className={styles.tripTitle}>{trip.title}</h3>
                {trip.city_names && (
                  <p className={styles.tripCities}>📍 {trip.city_names.split(",").slice(0, 3).join(" → ")}</p>
                )}
                {trip.start_date && (
                  <p className={styles.tripDates}>🗓 {trip.start_date} {trip.end_date ? `→ ${trip.end_date}` : ""}</p>
                )}
                <div className={styles.tripFooter}>
                  <span className={styles.tripViewBtn}>View Trip →</span>
                </div>
              </Link>
            ))}
            <Link href="/trips/create" className={styles.newTripCard} id="dashboard-new-trip-card">
              <span className={styles.newTripIcon}>+</span>
              <span className={styles.newTripLabel}>Plan a new trip</span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
