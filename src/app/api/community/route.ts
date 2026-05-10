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

  const sqlite = new Database(DB_PATH);
  let posts;

  if (tripId) {
    posts = sqlite.prepare(`
      SELECT cp.*, u.name as user_name, u.image as user_image, c.name as city_name
      FROM community_posts cp
      LEFT JOIN users u ON u.id = cp.user_id
      LEFT JOIN cities c ON c.id = cp.city_id
      WHERE cp.trip_id = ?
      ORDER BY cp.created_at DESC
    `).all(tripId);
  } else {
    posts = sqlite.prepare(`
      SELECT cp.*, u.name as user_name, u.image as user_image, c.name as city_name
      FROM community_posts cp
      LEFT JOIN users u ON u.id = cp.user_id
      LEFT JOIN cities c ON c.id = cp.city_id
      ORDER BY cp.created_at DESC
      LIMIT 50
    `).all();
  }

  sqlite.close();
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, content, tripId, cityId } = await req.json();
  const sqlite = new Database(DB_PATH);
  const id = uuidv4();
  sqlite.prepare("INSERT INTO community_posts (id, user_id, trip_id, title, content, city_id) VALUES (?, ?, ?, ?, ?, ?)").run(id, session.user!.id!, tripId || null, title, content, cityId || null);
  const post = sqlite.prepare("SELECT * FROM community_posts WHERE id = ?").get(id);
  sqlite.close();
  return NextResponse.json({ post }, { status: 201 });
}
