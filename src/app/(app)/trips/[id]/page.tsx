import Database from "better-sqlite3";
import path from "path";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import styles from "./trip.module.css";
import StayAndTravelSuggestions from "./StayAndTravelSuggestions";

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

async function getTripData(id: string, userId: string) {
  const sqlite = new Database(DB_PATH);
  const trip = sqlite.prepare("SELECT * FROM trips WHERE id = ? AND user_id = ?").get(id, userId) as {
    id: string; title: string; description: string; status: string;
    start_date: string; end_date: string; total_budget: number; cover_image: string;
  } | undefined;

  if (!trip) { sqlite.close(); return null; }

  const stops = sqlite.prepare(`
    SELECT s.*, c.name as city_name, c.country, c.image_url as city_image, c.lat, c.lng
    FROM stops s LEFT JOIN cities c ON c.id = s.city_id
    WHERE s.trip_id = ?
    ORDER BY s.day_number, s.order_index
  `).all(id) as Array<{
    id: string; city_name: string; country: string; city_image: string;
    day_number: number; notes: string; accommodation_cost: number; transport_cost: number;
  }>;

  const stopIds = stops.map((s) => s.id);
  const activities = stopIds.length > 0 ? sqlite.prepare(`
    SELECT sa.*, a.name as activity_name, a.type, a.cost as base_cost, a.duration_hours, a.description
    FROM stop_activities sa
    LEFT JOIN activities a ON a.id = sa.activity_id
    WHERE sa.stop_id IN (${stopIds.map(() => "?").join(",")})
    ORDER BY sa.scheduled_time
  `).all(...stopIds) as Array<{
    stop_id: string; activity_name: string; custom_name: string;
    type: string; base_cost: number; custom_cost: number;
    duration_hours: number; scheduled_time: string;
  }> : [];

  const costs = sqlite.prepare("SELECT * FROM expected_costs WHERE trip_id = ?").all(id) as Array<{ category: string; amount: number }>;
  const share = sqlite.prepare("SELECT * FROM public_shares WHERE trip_id = ?").get(id) as { share_token: string } | undefined;

  sqlite.close();
  return { trip, stops, activities, costs, share };
}

function typeIcon(type: string) {
  const map: Record<string, string> = { adventure: "🏄", culture: "🏛️", food: "🍜", relaxation: "🧘", shopping: "🛍️", nature: "🌿" };
  return map[type] || "🎯";
}

export default async function TripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session || !session.user) {
    redirect("/login");
  }
  const data = await getTripData(id, session.user.id!);

  if (!data) notFound();
  const { trip, stops, activities, costs, share } = data;

  // Group stops by day
  const days = Array.from(new Set(stops.map((s) => s.day_number))).sort((a, b) => a - b);
  const actsByStop = activities.reduce((acc: Record<string, typeof activities>, a) => {
    (acc[a.stop_id] ||= []).push(a);
    return acc;
  }, {});

  const totalCosts = costs.reduce((sum, c) => sum + c.amount, 0);
  const cityCount = new Set(stops.map((s) => s.city_name).filter(Boolean)).size;

  return (
    <div className="fade-in">
      {/* Header */}
      <div className={styles.tripHeader}>
        <div className={styles.tripHeaderLeft}>
          <span className={`badge ${trip.status === "ongoing" ? "badge-success" : trip.status === "upcoming" ? "badge-primary" : "badge-muted"}`}>
            {trip.status === "ongoing" ? "🚀" : trip.status === "upcoming" ? "📅" : "✅"} {trip.status}
          </span>
          <h1 className={styles.tripTitle}>{trip.title}</h1>
          {trip.description && <p className={styles.tripDescription}>{trip.description}</p>}
          <div className={styles.tripMeta}>
            {trip.start_date && <span>🗓 {trip.start_date}{trip.end_date ? ` → ${trip.end_date}` : ""}</span>}
            <span>📍 {cityCount} cit{cityCount !== 1 ? "ies" : "y"}</span>
            <span>🛑 {stops.length} stop{stops.length !== 1 ? "s" : ""}</span>
            {totalCosts > 0 && <span>💰 ₹{totalCosts.toLocaleString("en-IN")} estimated</span>}
          </div>
        </div>
        <div className={styles.tripHeaderActions}>
          <Link href={`/trips/${id}/edit`} className="btn btn-secondary" id="trip-edit-btn">✏ Edit Itinerary</Link>
          <Link href={`/trips/${id}/hotel-stays`} className="btn btn-secondary" id="trip-hotels-btn">🏨 Hotels</Link>
          <Link href={`/trips/${id}/budget`} className="btn btn-secondary" id="trip-budget-btn">💰 Budget</Link>
          <Link href={`/trips/${id}/checklist`} className="btn btn-secondary" id="trip-checklist-btn">☑ Checklist</Link>
          <Link href={`/trips/${id}/notes`} className="btn btn-secondary" id="trip-notes-btn">📝 Notes</Link>
          <Link href={`/trips/${id}/invoice`} className="btn btn-primary" id="trip-invoice-btn">📄 Invoice</Link>
          {share && (
            <a href={`/share/${share.share_token}`} target="_blank" rel="noopener" className="btn btn-secondary" id="trip-share-btn">📤 Share</a>
          )}
        </div>
      </div>

      {/* Quick stats bar */}
      <div className={styles.statsBar}>
        {[
          { label: "Days", value: days.length || 0 },
          { label: "Cities", value: cityCount },
          { label: "Activities", value: activities.length },
          { label: "Budget", value: totalCosts > 0 ? `₹${totalCosts.toLocaleString("en-IN")}` : "—" },
        ].map((s) => (
          <div key={s.label} className={styles.quickStat}>
            <span className={styles.quickStatVal}>{s.value}</span>
            <span className={styles.quickStatLabel}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Itinerary — Day-wise view matching wireframe */}
      {stops.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🗺️</div>
          <p className="empty-state-title">No itinerary yet</p>
          <p className="empty-state-text">Start adding stops and activities to build your trip</p>
          <Link href={`/trips/${id}/edit`} className="btn btn-primary mt-2">Build Itinerary →</Link>
        </div>
      ) : (
        <div className={styles.itinerary}>
          {days.map((day) => {
            const dayStops = stops.filter((s) => s.day_number === day);
            return (
              <div key={day} className={styles.daySection} id={`day-${day}`}>
                <div className={styles.dayHeader}>
                  <div className={styles.dayBadge}>Day {day}</div>
                  <div className={styles.dayLine} />
                </div>

                {dayStops.map((stop) => {
                  const stopActs = actsByStop[stop.id] || [];
                  const stopCost = stopActs.reduce((sum: number, a) => sum + (a.custom_cost ?? a.base_cost ?? 0), 0)
                    + (stop.accommodation_cost || 0) + (stop.transport_cost || 0);

                  return (
                    <div key={stop.id} className={styles.stopCard}>
                      <div className={styles.stopHeader}>
                        <div className={styles.stopCity}>
                          {stop.city_image && (
                            <img src={stop.city_image} alt={stop.city_name} className={styles.stopCityImg} />
                          )}
                          <div>
                            <h3 className={styles.stopCityName}>{stop.city_name || "Unknown City"}</h3>
                            <p className={styles.stopCountry}>{stop.country}</p>
                          </div>
                        </div>
                        {stopCost > 0 && (
                          <span className={styles.stopCostTag}>💰 ₹{stopCost.toLocaleString("en-IN")}</span>
                        )}
                      </div>

                      {/* Two-column: Physical Activity | Expense — from wireframe */}
                      <div className={styles.stopColumns}>
                        <div className={styles.stopCol}>
                          <div className={styles.stopColHeader}>Physical Activity</div>
                          {stopActs.length === 0 ? (
                            <p className={styles.noActivities}>No activities yet</p>
                          ) : (
                            stopActs.map((act, i) => (
                              <div key={i} className={styles.actRow}>
                                <span className={styles.actIcon}>{typeIcon(act.type)}</span>
                                <span className={styles.actName}>{act.custom_name || act.activity_name}</span>
                                {act.scheduled_time && <span className={styles.actTime}>{act.scheduled_time}</span>}
                              </div>
                            ))
                          )}
                          {stop.notes && <p className={styles.stopNotes}>📝 {stop.notes}</p>}
                        </div>
                        <div className={styles.stopCol}>
                          <div className={styles.stopColHeader}>Expense</div>
                          {stopActs.map((act, i) => (
                            <div key={i} className={styles.expenseRow}>
                              <span className={styles.expenseName}>{act.custom_name || act.activity_name}</span>
                              <span className={styles.expenseAmt}>₹{(act.custom_cost ?? act.base_cost ?? 0).toLocaleString("en-IN")}</span>
                            </div>
                          ))}
                          {stop.accommodation_cost > 0 && (
                            <div className={styles.expenseRow}>
                              <span className={styles.expenseName}>🏨 Accommodation</span>
                              <span className={styles.expenseAmt}>₹{stop.accommodation_cost.toLocaleString("en-IN")}</span>
                            </div>
                          )}
                          {stop.transport_cost > 0 && (
                            <div className={styles.expenseRow}>
                              <span className={styles.expenseName}>🚌 Transport</span>
                              <span className={styles.expenseAmt}>₹{stop.transport_cost.toLocaleString("en-IN")}</span>
                            </div>
                          )}
                          {stopCost > 0 && (
                            <div className={`${styles.expenseRow} ${styles.expenseTotal}`}>
                              <span>Total</span>
                              <span>₹{stopCost.toLocaleString("en-IN")}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Newly added Hotels and Travel modes recommendations section! */}
      <StayAndTravelSuggestions stops={stops} />
    </div>
  );
}
