import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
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
  if (!session || (session.user as { role?: string }).role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sqlite = new Database(DB_PATH);

  const stats = {
    totalUsers: (sqlite.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number }).count,
    totalTrips: (sqlite.prepare("SELECT COUNT(*) as count FROM trips").get() as { count: number }).count,
    totalCities: (sqlite.prepare("SELECT COUNT(*) as count FROM cities").get() as { count: number }).count,
    totalActivities: (sqlite.prepare("SELECT COUNT(*) as count FROM activities").get() as { count: number }).count,
    tripsOngoing: (sqlite.prepare("SELECT COUNT(*) as count FROM trips WHERE status = 'ongoing'").get() as { count: number }).count,
    tripsCompleted: (sqlite.prepare("SELECT COUNT(*) as count FROM trips WHERE status = 'completed'").get() as { count: number }).count,
    tripsUpcoming: (sqlite.prepare("SELECT COUNT(*) as count FROM trips WHERE status = 'upcoming'").get() as { count: number }).count,
  };

  const popularCities = sqlite.prepare(`
    SELECT c.name, c.country, c.popularity_score, COUNT(s.id) as trip_count
    FROM cities c LEFT JOIN stops s ON s.city_id = c.id
    GROUP BY c.id ORDER BY trip_count DESC, c.popularity_score DESC LIMIT 10
  `).all();

  const recentUsers = sqlite.prepare(`
    SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 10
  `).all();

  const recentTrips = sqlite.prepare(`
    SELECT t.*, u.name as user_name FROM trips t
    LEFT JOIN users u ON u.id = t.user_id
    ORDER BY t.created_at DESC LIMIT 10
  `).all();

  const tripsPerDay = sqlite.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM trips
    WHERE created_at >= DATE('now', '-30 days')
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `).all();

  sqlite.close();
  return NextResponse.json({ stats, popularCities, recentUsers, recentTrips, tripsPerDay });
}
