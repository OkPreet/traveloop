import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
import path from "path";
import { auth } from "@/lib/auth";

const DB_PATH = path.join(process.cwd(), "travelloop.db");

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
