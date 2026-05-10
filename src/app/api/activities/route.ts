import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
import path from "path";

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
  const sqlite = new Database(DB_PATH);
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const type = searchParams.get("type") || "";
  const cityId = searchParams.get("cityId") || "";
  const sort = searchParams.get("sort") || "cost_asc";
  const limit = parseInt(searchParams.get("limit") || "100");

  let query = `
    SELECT a.*, c.name as city_name, c.state as city_state, c.country
    FROM activities a
    LEFT JOIN cities c ON c.id = a.city_id
    WHERE c.country = 'India'
  `;
  const params: (string | number)[] = [];

  if (q) { query += " AND a.name LIKE ?"; params.push(`%${q}%`); }
  if (type) { query += " AND a.type = ?"; params.push(type); }
  if (cityId) { query += " AND a.city_id = ?"; params.push(cityId); }

  if (sort === "cost_asc") query += " ORDER BY a.cost ASC";
  else if (sort === "cost_desc") query += " ORDER BY a.cost DESC";
  else if (sort === "duration") query += " ORDER BY a.duration_hours ASC";
  else if (sort === "name") query += " ORDER BY a.name ASC";

  query += " LIMIT ?";
  params.push(limit);

  const activities = sqlite.prepare(query).all(...params);
  sqlite.close();
  return NextResponse.json({ activities });
}
