import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";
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
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tripId = searchParams.get("tripId");
  if (!tripId) return NextResponse.json({ error: "tripId required" }, { status: 400 });

  const sqlite = new Database(DB_PATH);
  const costs = sqlite.prepare("SELECT * FROM expected_costs WHERE trip_id = ? ORDER BY category").all(tripId);
  sqlite.close();
  return NextResponse.json({ costs });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tripId, category, amount, notes } = await req.json();
  const sqlite = new Database(DB_PATH);

  const trip = sqlite.prepare("SELECT id FROM trips WHERE id = ? AND user_id = ?").get(tripId, session.user!.id!);
  if (!trip) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  const id = uuidv4();
  sqlite.prepare("INSERT INTO expected_costs (id, trip_id, category, amount, notes) VALUES (?, ?, ?, ?, ?)").run(id, tripId, category, amount, notes || null);
  const cost = sqlite.prepare("SELECT * FROM expected_costs WHERE id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ cost }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { costId } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare(`
    DELETE FROM expected_costs WHERE id = ?
    AND trip_id IN (SELECT id FROM trips WHERE user_id = ?)
  `).run(costId, session.user!.id!);
  sqlite.close();
  return NextResponse.json({ success: true });
}
