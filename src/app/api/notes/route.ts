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
  const notesList = sqlite.prepare("SELECT * FROM notes WHERE trip_id = ? ORDER BY created_at DESC").all(tripId);
  sqlite.close();
  return NextResponse.json({ notes: notesList });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tripId, content, dayNumber } = await req.json();
  const sqlite = new Database(DB_PATH);
  const id = uuidv4();
  sqlite.prepare("INSERT INTO notes (id, trip_id, content, day_number) VALUES (?, ?, ?, ?)").run(id, tripId, content, dayNumber || null);
  const note = sqlite.prepare("SELECT * FROM notes WHERE id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ note }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { noteId, content } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare("UPDATE notes SET content = ?, updated_at = datetime('now') WHERE id = ?").run(content, noteId);
  const note = sqlite.prepare("SELECT * FROM notes WHERE id = ?").get(noteId);
  sqlite.close();
  return NextResponse.json({ note });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { noteId } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare("DELETE FROM notes WHERE id = ?").run(noteId);
  sqlite.close();
  return NextResponse.json({ success: true });
}
