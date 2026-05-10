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
  const { searchParams } = new URL(req.url);
  const tripId = searchParams.get("tripId");
  if (!tripId) return NextResponse.json({ error: "tripId required" }, { status: 400 });

  const sqlite = new Database(DB_PATH);
  const stays = sqlite.prepare(`
    SELECT h.*, c.name as city_name, c.state
    FROM hotel_stays h
    LEFT JOIN cities c ON c.id = h.city_id
    WHERE h.trip_id = ?
    ORDER BY h.check_in_date ASC
  `).all(tripId);
  sqlite.close();
  return NextResponse.json({ stays });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { tripId, cityId, hotelName, checkInDate, checkOutDate, checkInTime, checkOutTime, costPerNight, totalNights, roomType, confirmationNumber, address, notes } = body;

  const sqlite = new Database(DB_PATH);
  const id = uuidv4();
  sqlite.prepare(`
    INSERT INTO hotel_stays (id, trip_id, city_id, hotel_name, check_in_date, check_out_date, check_in_time, check_out_time, cost_per_night, total_nights, room_type, confirmation_number, address, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tripId, cityId || null, hotelName, checkInDate || null, checkOutDate || null, checkInTime || null, checkOutTime || null, costPerNight || 0, totalNights || 1, roomType || null, confirmationNumber || null, address || null, notes || null);

  const stay = sqlite.prepare("SELECT h.*, c.name as city_name FROM hotel_stays h LEFT JOIN cities c ON c.id = h.city_id WHERE h.id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ stay }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { stayId, ...fields } = body;
  const sqlite = new Database(DB_PATH);

  const allowed = ["hotel_name", "check_in_date", "check_out_date", "check_in_time", "check_out_time", "cost_per_night", "total_nights", "room_type", "confirmation_number", "address", "notes"];
  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  for (const [k, v] of Object.entries(fields)) {
    const col = k.replace(/([A-Z])/g, "_$1").toLowerCase();
    if (allowed.includes(col)) { updates.push(`${col} = ?`); values.push(v as string | number | null); }
  }

  if (updates.length > 0) {
    sqlite.prepare(`UPDATE hotel_stays SET ${updates.join(", ")} WHERE id = ?`).run(...values, stayId);
  }
  const stay = sqlite.prepare("SELECT * FROM hotel_stays WHERE id = ?").get(stayId);
  sqlite.close();
  return NextResponse.json({ stay });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { stayId } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare("DELETE FROM hotel_stays WHERE id = ?").run(stayId);
  sqlite.close();
  return NextResponse.json({ success: true });
}
