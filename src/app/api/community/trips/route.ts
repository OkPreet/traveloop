import { NextRequest, NextResponse } from "next/server";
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

export async function GET(req: NextRequest) {
  const sqlite = new Database(DB_PATH);

  // Fetch all trips that are shared (have a public_shares entry)
  const sharedTrips = sqlite.prepare(`
    SELECT t.*, u.name as user_name, ps.share_token
    FROM trips t
    JOIN public_shares ps ON ps.trip_id = t.id
    JOIN users u ON u.id = t.user_id
    ORDER BY t.created_at DESC
  `).all() as Array<{ id: string; title: string; description: string; start_date: string; end_date: string; user_name: string; share_token: string }>;

  // For each trip, fetch stops, activities, hotel stays and calculate total cost
  const tripsWithDetails = sharedTrips.map(trip => {
    const stops = sqlite.prepare(`
      SELECT s.*, c.name as city_name, c.state
      FROM stops s LEFT JOIN cities c ON c.id = s.city_id
      WHERE s.trip_id = ? ORDER BY s.day_number, s.order_index
    `).all(trip.id) as Array<{ id: string; city_name: string; state: string; accommodation_cost: number; transport_cost: number }>;

    const stopIds = stops.map(s => s.id);
    const activities = stopIds.length > 0 ? sqlite.prepare(`
      SELECT sa.*, a.name as activity_name, a.cost as base_cost
      FROM stop_activities sa LEFT JOIN activities a ON a.id = sa.activity_id
      WHERE sa.stop_id IN (${stopIds.map(() => "?").join(",")})
    `).all(...stopIds) as Array<{ custom_cost: number; base_cost: number }> : [];

    const hotels = sqlite.prepare("SELECT * FROM hotel_stays WHERE trip_id = ?").all(trip.id) as Array<{ total_nights: number; cost_per_night: number }>;
    
    const costs = sqlite.prepare("SELECT * FROM expected_costs WHERE trip_id = ?").all(trip.id) as Array<{ category: string; amount: number }>;

    const actTotal = activities.reduce((s, a) => s + (a.custom_cost ?? a.base_cost ?? 0), 0);
    const hotelTotal = hotels.reduce((s, h) => s + (h.total_nights * h.cost_per_night), 0);
    const stopTransportTotal = stops.reduce((s, st) => s + (st.transport_cost || 0), 0);
    const extraTotal = costs.reduce((s, c) => s + c.amount, 0);

    const grandTotal = actTotal + hotelTotal + stopTransportTotal + extraTotal;

    return {
      ...trip,
      stops,
      total_cost: grandTotal,
      stops_count: stops.length,
      cities_list: [...new Set(stops.map(s => s.city_name).filter(Boolean))]
    };
  });

  sqlite.close();
  return NextResponse.json({ trips: tripsWithDetails });
}
