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

  const { tripId } = await req.json();
  const sqlite = new Database(DB_PATH);

  const trip = sqlite.prepare("SELECT id FROM trips WHERE id = ? AND user_id = ?").get(tripId, session.user!.id!);
  if (!trip) { sqlite.close(); return NextResponse.json({ error: "Not found" }, { status: 404 }); }

  const existing = sqlite.prepare("SELECT * FROM public_shares WHERE trip_id = ?").get(tripId);
  if (existing) { sqlite.close(); return NextResponse.json({ share: existing }); }

  const id = uuidv4();
  const shareToken = uuidv4();
  sqlite.prepare("INSERT INTO public_shares (id, trip_id, share_token) VALUES (?, ?, ?)").run(id, tripId, shareToken);
  const share = sqlite.prepare("SELECT * FROM public_shares WHERE id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ share }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tripId } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare(`
    DELETE FROM public_shares WHERE trip_id = ?
    AND trip_id IN (SELECT id FROM trips WHERE user_id = ?)
  `).run(tripId, session.user!.id!);
  sqlite.close();
  return NextResponse.json({ success: true });
}
