import { NextRequest, NextResponse } from "next/server";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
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

export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json();
    if (!name || !email || !password) {
      return NextResponse.json({ error: "All fields required" }, { status: 400 });
    }

    const sqlite = new Database(DB_PATH);
    const existing = sqlite.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      sqlite.close();
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 10);
    const id = uuidv4();
    sqlite.prepare("INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)").run(id, name, email, hashed);
    sqlite.close();

    return NextResponse.json({ success: true, message: "Account created successfully" });
  } catch {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
