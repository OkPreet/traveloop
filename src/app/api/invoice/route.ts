import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
import path from "path";
import { auth } from "@/lib/auth";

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
  const { searchParams } = new URL(req.url);
  const tripId = searchParams.get("tripId");
  if (!tripId) return NextResponse.json({ error: "tripId required" }, { status: 400 });

  const sqlite = new Database(DB_PATH);

  const trip = sqlite.prepare(`
    SELECT t.*, u.name as user_name, u.email as user_email
    FROM trips t JOIN users u ON u.id = t.user_id WHERE t.id = ?
  `).get(tripId) as Record<string, unknown>;

  if (!trip) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  const stops = sqlite.prepare(`
    SELECT s.*, c.name as city_name, c.state
    FROM stops s LEFT JOIN cities c ON c.id = s.city_id
    WHERE s.trip_id = ? ORDER BY s.day_number, s.order_index
  `).all(tripId) as Array<{ id: string; city_name: string; state: string; accommodation_cost: number; transport_cost: number }>;

  const stopIds = stops.map(s => s.id);
  const activities = stopIds.length > 0 ? sqlite.prepare(`
    SELECT sa.*, a.name as activity_name, a.type, a.cost as base_cost
    FROM stop_activities sa LEFT JOIN activities a ON a.id = sa.activity_id
    WHERE sa.stop_id IN (${stopIds.map(() => "?").join(",")})
  `).all(...stopIds) as Array<{ stop_id: string; activity_name: string; custom_name: string; custom_cost: number; base_cost: number; type: string }> : [];

  const costs = sqlite.prepare("SELECT * FROM expected_costs WHERE trip_id = ?").all(tripId) as Array<{ category: string; amount: number; notes: string }>;
  const hotels = sqlite.prepare("SELECT h.*, c.name as city_name FROM hotel_stays h LEFT JOIN cities c ON c.id = h.city_id WHERE h.trip_id = ? ORDER BY h.check_in_date").all(tripId) as Array<{ hotel_name: string; city_name: string; total_nights: number; cost_per_night: number; room_type: string; check_in_date: string; check_out_date: string; confirmation_number: string }>;

  // Build invoice line items
  const actTotal = activities.reduce((s, a) => s + (a.custom_cost ?? a.base_cost ?? 0), 0);
  const hotelTotal = hotels.reduce((s, h) => s + (h.total_nights * h.cost_per_night), 0);
  const transportTotal = stops.reduce((s, st) => s + (st.transport_cost || 0), 0) + (costs.filter(c => c.category === "transport").reduce((s, c) => s + c.amount, 0));
  const extraCosts = costs.filter(c => c.category !== "transport");
  const extraTotal = extraCosts.reduce((s, c) => s + c.amount, 0);
  const grandTotal = actTotal + hotelTotal + transportTotal + extraTotal;

  sqlite.close();
  return NextResponse.json({ trip, stops, activities, costs, hotels, summary: { actTotal, hotelTotal, transportTotal, extraTotal, grandTotal } });
}
