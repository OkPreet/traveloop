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

  const { stopId, activityId, scheduledTime, customName, customCost, notes } = await req.json();
  const sqlite = new Database(DB_PATH);

  const id = uuidv4();
  sqlite.prepare(`
    INSERT INTO stop_activities (id, stop_id, activity_id, scheduled_time, custom_name, custom_cost, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, stopId, activityId || null, scheduledTime || null, customName || null, customCost || null, notes || null);

  const sa = sqlite.prepare("SELECT sa.*, a.name as activity_name, a.type, a.cost as base_cost FROM stop_activities sa LEFT JOIN activities a ON a.id = sa.activity_id WHERE sa.id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ stopActivity: sa }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { saId } = await req.json();
  const sqlite = new Database(DB_PATH);
  sqlite.prepare("DELETE FROM stop_activities WHERE id = ?").run(saId);
  sqlite.close();
  return NextResponse.json({ success: true });
}
