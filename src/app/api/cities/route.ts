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
  const state = searchParams.get("state") || "";
  const sort = searchParams.get("sort") || "popularity";
  const limit = parseInt(searchParams.get("limit") || "50");

  let query = "SELECT * FROM cities WHERE country = 'India'";
  const params: (string | number)[] = [];

  if (q) {
    query += " AND (name LIKE ? OR state LIKE ? OR description LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (state) {
    query += " AND state = ?";
    params.push(state);
  }

  if (sort === "popularity") query += " ORDER BY popularity_score DESC";
  else if (sort === "cost_asc") query += " ORDER BY cost_index ASC";
  else if (sort === "cost_desc") query += " ORDER BY cost_index DESC";
  else if (sort === "name") query += " ORDER BY name ASC";
  else query += " ORDER BY popularity_score DESC";

  query += " LIMIT ?";
  params.push(limit);

  const cities = sqlite.prepare(query).all(...params);
  sqlite.close();
  return NextResponse.json({ cities });
}
