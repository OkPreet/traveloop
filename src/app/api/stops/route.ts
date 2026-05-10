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

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tripId, cityId, dayNumber, orderIndex, notes, accommodationCost, transportCost } = await req.json();
  const sqlite = new Database(DB_PATH);

  const trip = sqlite.prepare("SELECT id FROM trips WHERE id = ? AND user_id = ?").get(tripId, session.user!.id!);
  if (!trip) { sqlite.close(); return NextResponse.json({ error: "Trip not found" }, { status: 404 }); }

  const id = uuidv4();
  sqlite.prepare(`
    INSERT INTO stops (id, trip_id, city_id, day_number, order_index, notes, accommodation_cost, transport_cost)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, tripId, cityId || null, dayNumber || 1, orderIndex || 0, notes || null, accommodationCost || 0, transportCost || 0);

  const stop = sqlite.prepare(`
    SELECT s.*, c.name as city_name, c.country, c.image_url as city_image
    FROM stops s LEFT JOIN cities c ON c.id = s.city_id WHERE s.id = ?
  `).get(id);
  sqlite.close();

  return NextResponse.json({ stop }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { stopId, accommodationCost, transportCost } = await req.json();
  const sqlite = new Database(DB_PATH);

  const stop = sqlite.prepare(`
    SELECT s.id FROM stops s JOIN trips t ON t.id = s.trip_id WHERE s.id = ? AND t.user_id = ?
  `).get(stopId, session.user!.id!);

  if (!stop) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  sqlite.prepare(`
    UPDATE stops SET accommodation_cost = ?, transport_cost = ? WHERE id = ?
  `).run(accommodationCost, transportCost, stopId);

  const updatedStop = sqlite.prepare("SELECT * FROM stops WHERE id = ?").get(stopId);
  sqlite.close();
  return NextResponse.json({ stop: updatedStop });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { stopId } = await req.json();
  const sqlite = new Database(DB_PATH);

  const stop = sqlite.prepare(`
    SELECT s.id FROM stops s JOIN trips t ON t.id = s.trip_id WHERE s.id = ? AND t.user_id = ?
  `).get(stopId, session.user!.id!);

  if (!stop) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  sqlite.prepare("DELETE FROM stops WHERE id = ?").run(stopId);
  sqlite.close();
  return NextResponse.json({ success: true });
}
