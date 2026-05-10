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
  const items = sqlite.prepare("SELECT * FROM checklist_items WHERE trip_id = ? ORDER BY category, created_at").all(tripId);
  sqlite.close();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tripId, label, category } = await req.json();
  const sqlite = new Database(DB_PATH);

  const id = uuidv4();
  sqlite.prepare("INSERT INTO checklist_items (id, trip_id, label, category) VALUES (?, ?, ?, ?)").run(id, tripId, label, category || "general");
  const item = sqlite.prepare("SELECT * FROM checklist_items WHERE id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { itemId, isChecked, label } = await req.json();
  const sqlite = new Database(DB_PATH);

  if (isChecked !== undefined) {
    sqlite.prepare("UPDATE checklist_items SET is_checked = ? WHERE id = ?").run(isChecked ? 1 : 0, itemId);
  }
  if (label !== undefined) {
    sqlite.prepare("UPDATE checklist_items SET label = ? WHERE id = ?").run(label, itemId);
  }
  const item = sqlite.prepare("SELECT * FROM checklist_items WHERE id = ?").get(itemId);
  sqlite.close();
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { itemId } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare("DELETE FROM checklist_items WHERE id = ?").run(itemId);
  sqlite.close();
  return NextResponse.json({ success: true });
}
