import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";
import path from "path";
import { auth } from "@/lib/auth";

const DB_PATH = path.join(process.cwd(), "travelloop.db");

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sqlite = new Database(DB_PATH);
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 100;

  let query = "SELECT t.*, GROUP_CONCAT(c.name) as city_names FROM trips t LEFT JOIN stops s ON s.trip_id = t.id LEFT JOIN cities c ON c.id = s.city_id WHERE t.user_id = ?";
  const params: (string | number)[] = [session.user!.id!];

  if (status) {
    query += " AND t.status = ?";
    params.push(status);
  }

  query += " GROUP BY t.id ORDER BY t.created_at DESC LIMIT ?";
  params.push(limit);

  const trips = sqlite.prepare(query).all(...params);
  sqlite.close();

  return NextResponse.json({ trips });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, description, startDate, endDate, totalBudget } = await req.json();
  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  const sqlite = new Database(DB_PATH);
  const id = uuidv4();

  // Auto-detect status
  const now = new Date().toISOString().split("T")[0];
  let status = "upcoming";
  if (startDate && endDate) {
    if (now >= startDate && now <= endDate) status = "ongoing";
    else if (now > endDate) status = "completed";
  }

  sqlite.prepare(`
    INSERT INTO trips (id, user_id, title, description, start_date, end_date, status, total_budget)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, session.user!.id!, title, description || null, startDate || null, endDate || null, status, totalBudget || 0);

  const trip = sqlite.prepare("SELECT * FROM trips WHERE id = ?").get(id);
  sqlite.close();

  return NextResponse.json({ trip }, { status: 201 });
}
