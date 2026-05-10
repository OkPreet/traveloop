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

  const { title, description, startDate, endDate, totalBudget, cityId, cityIds } = await req.json();
  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  const sqlite = new Database(DB_PATH);
  
  // Verify that the user exists in the database (handles cases where database was reseeded but user has old cookie)
  const userExists = sqlite.prepare("SELECT id FROM users WHERE id = ?").get(session.user!.id!);
  if (!userExists) {
    sqlite.close();
    return NextResponse.json({ 
      error: "Your session is invalid because this user account no longer exists (likely due to a database reset). Please sign out and sign in again to sync your account." 
    }, { status: 401 });
  }

  const id = uuidv4();

  // Auto-detect status
  const now = new Date().toISOString().split("T")[0];
  let status = "upcoming";
  if (startDate && endDate) {
    if (now >= startDate && now <= endDate) status = "ongoing";
    else if (now > endDate) status = "completed";
  }

  // Use a transaction to ensure both trip and stops are created atomically
  sqlite.transaction(() => {
    sqlite.prepare(`
      INSERT INTO trips (id, user_id, title, description, start_date, end_date, status, total_budget)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, session.user!.id!, title, description || null, startDate || null, endDate || null, status, totalBudget || 0);

    // Auto-create stops if cityId or cityIds are provided
    if (cityIds && Array.isArray(cityIds) && cityIds.length > 0) {
      cityIds.forEach((cId, idx) => {
        sqlite.prepare(`
          INSERT INTO stops (id, trip_id, city_id, day_number, order_index, notes, accommodation_cost, transport_cost)
          VALUES (?, ?, ?, ?, ?, ?, 0, 0)
        `).run(uuidv4(), id, cId, idx + 1, 0, `Day ${idx + 1} Stop`);
      });
    } else if (cityId) {
      sqlite.prepare(`
        INSERT INTO stops (id, trip_id, city_id, day_number, order_index, notes, accommodation_cost, transport_cost)
        VALUES (?, ?, ?, ?, ?, ?, 0, 0)
      `).run(uuidv4(), id, cityId, 1, 0, "Initial Destination");
    }
  })();

  const trip = sqlite.prepare("SELECT * FROM trips WHERE id = ?").get(id);
  sqlite.close();

  return NextResponse.json({ trip }, { status: 201 });
}
