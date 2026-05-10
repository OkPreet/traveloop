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

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const sqlite = new Database(DB_PATH);
  const trip = sqlite.prepare("SELECT * FROM trips WHERE id = ? AND user_id = ?").get(id, session.user!.id!);
  if (!trip) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  const stops = sqlite.prepare(`
    SELECT s.*, c.name as city_name, c.country, c.image_url as city_image, c.lat, c.lng
    FROM stops s
    LEFT JOIN cities c ON c.id = s.city_id
    WHERE s.trip_id = ?
    ORDER BY s.day_number, s.order_index
  `).all(id);

  const stopIds = (stops as { id: string }[]).map((s) => s.id);
  const activities = stopIds.length > 0
    ? sqlite.prepare(`
        SELECT sa.*, a.name as activity_name, a.type, a.cost as base_cost, a.duration_hours
        FROM stop_activities sa
        LEFT JOIN activities a ON a.id = sa.activity_id
        WHERE sa.stop_id IN (${stopIds.map(() => "?").join(",")})
      `).all(...stopIds)
    : [];

  const costs = sqlite.prepare("SELECT * FROM expected_costs WHERE trip_id = ? ORDER BY category").all(id);
  const checklist = sqlite.prepare("SELECT * FROM checklist_items WHERE trip_id = ? ORDER BY category, created_at").all(id);
  const notesList = sqlite.prepare("SELECT * FROM notes WHERE trip_id = ? ORDER BY created_at DESC").all(id);
  const share = sqlite.prepare("SELECT * FROM public_shares WHERE trip_id = ?").get(id);

  sqlite.close();
  return NextResponse.json({ trip, stops, activities, costs, checklist, notes: notesList, share });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const body = await req.json();
  const sqlite = new Database(DB_PATH);
  const trip = sqlite.prepare("SELECT id FROM trips WHERE id = ? AND user_id = ?").get(id, session.user!.id!);
  if (!trip) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  if (body.title !== undefined) { fields.push("title = ?"); values.push(body.title); }
  if (body.description !== undefined) { fields.push("description = ?"); values.push(body.description); }
  if (body.startDate !== undefined) { fields.push("start_date = ?"); values.push(body.startDate); }
  if (body.endDate !== undefined) { fields.push("end_date = ?"); values.push(body.endDate); }
  if (body.status !== undefined) { fields.push("status = ?"); values.push(body.status); }
  if (body.totalBudget !== undefined) { fields.push("total_budget = ?"); values.push(body.totalBudget); }
  if (body.coverImage !== undefined) { fields.push("cover_image = ?"); values.push(body.coverImage); }
  
  if (body.isFinalized !== undefined) { 
    fields.push("is_finalized = ?"); 
    values.push(body.isFinalized ? 1 : 0); 
  }

  const { v4: uuidv4 } = require("uuid");

  // Perform auto-calculations on finalization
  if (body.isFinalized) {
    // 1. Calculate stays cost
    const staysRow = sqlite.prepare("SELECT SUM(cost_per_night * total_nights) as total FROM hotel_stays WHERE trip_id = ?").get(id) as { total: number | null };
    const stopsAccRow = sqlite.prepare("SELECT SUM(accommodation_cost) as total FROM stops WHERE trip_id = ?").get(id) as { total: number | null };
    const totalStays = (staysRow?.total || 0) + (stopsAccRow?.total || 0);

    // 2. Calculate transport cost
    const stopsTransRow = sqlite.prepare("SELECT SUM(transport_cost) as total FROM stops WHERE trip_id = ?").get(id) as { total: number | null };
    const totalTransport = stopsTransRow?.total || 0;

    // 3. Calculate activities cost
    const stopsQuery = sqlite.prepare("SELECT id FROM stops WHERE trip_id = ?").all(id) as { id: string }[];
    const stopIds = stopsQuery.map(s => s.id);
    let totalActivities = 0;
    if (stopIds.length > 0) {
      const actRow = sqlite.prepare(`
        SELECT SUM(COALESCE(sa.custom_cost, a.cost, 0)) as total 
        FROM stop_activities sa 
        LEFT JOIN activities a ON a.id = sa.activity_id 
        WHERE sa.stop_id IN (${stopIds.map(() => "?").join(",")})
      `).get(...stopIds) as { total: number | null };
      totalActivities = actRow?.total || 0;
    }

    // 4. Clear existing expected costs
    sqlite.prepare("DELETE FROM expected_costs WHERE trip_id = ?").run(id);

    // 5. Insert new expected costs
    const insertCost = sqlite.prepare("INSERT INTO expected_costs (id, trip_id, category, amount, notes) VALUES (?, ?, ?, ?, ?)");
    insertCost.run(uuidv4(), id, "stay", totalStays, "Auto-calculated stays & hotel lodging");
    insertCost.run(uuidv4(), id, "transport", totalTransport, "Auto-calculated transport to stops");
    insertCost.run(uuidv4(), id, "activities", totalActivities, "Auto-calculated sights & activities");

    // 6. Set the total budget to the sum of these costs
    const grandTotal = totalStays + totalTransport + totalActivities;
    
    // Check if total_budget is already in fields, if so, replace it, otherwise add it
    const budgetIdx = fields.findIndex(f => f.startsWith("total_budget"));
    if (budgetIdx !== -1) {
      values[budgetIdx] = grandTotal;
    } else {
      fields.push("total_budget = ?");
      values.push(grandTotal);
    }
  }

  fields.push("updated_at = datetime('now')");

  sqlite.prepare(`UPDATE trips SET ${fields.join(", ")} WHERE id = ?`).run(...values, id);
  const updated = sqlite.prepare("SELECT * FROM trips WHERE id = ?").get(id);
  sqlite.close();

  return NextResponse.json({ trip: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const sqlite = new Database(DB_PATH);
  sqlite.prepare("DELETE FROM trips WHERE id = ? AND user_id = ?").run(id, session.user!.id!);
  sqlite.close();
  return NextResponse.json({ success: true });
}
