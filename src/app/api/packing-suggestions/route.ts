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

// Smart packing suggestions based on destinations and activity types
const PACKING_RULES: Record<string, { items: string[]; category: string }[]> = {
  Leh: [
    { items: ["Thermal innerwear", "Heavy winter jacket", "Woolen socks (4 pairs)", "Balaclava / face mask", "Gloves"], category: "clothing" },
    { items: ["Altitude sickness medication (Diamox)", "Sunscreen SPF 50+", "Lip balm"], category: "toiletries" },
  ],
  Shimla: [
    { items: ["Warm jacket", "Sweaters (2-3)", "Waterproof boots"], category: "clothing" },
    { items: ["Umbrella / raincoat"], category: "general" },
  ],
  Rishikesh: [
    { items: ["Quick-dry clothes", "Water shoes / sandals", "Sports shoes for trekking"], category: "clothing" },
    { items: ["Waterproof bag / dry bag", "Helmet and life jacket (for rafting — provided)"], category: "general" },
  ],
  Goa: [
    { items: ["Swimwear (2-3)", "Flip flops / sandals", "Light summer clothes", "Sarong / beach wrap"], category: "clothing" },
    { items: ["Sunscreen SPF 50+", "After-sun lotion", "Insect repellent"], category: "toiletries" },
  ],
  Varanasi: [
    { items: ["Modest clothing (full sleeves for temples)", "Comfortable walking sandals"], category: "clothing" },
    { items: ["Mosquito repellent", "Hand sanitizer"], category: "toiletries" },
  ],
  Kerala: [
    { items: ["Light cotton clothes", "Rain jacket / umbrella"], category: "clothing" },
    { items: ["Mosquito repellent", "Sunscreen"], category: "toiletries" },
  ],
};

const TYPE_PACKING: Record<string, string[]> = {
  adventure: ["First aid kit", "Energy bars / snacks", "Water bottle (1L)", "Whistle", "Torch / headlamp"],
  culture: ["Modest clothing (shoulders covered)", "Comfortable walking shoes", "Small backpack"],
  food: ["Antacids / digestive tablets", "Hand sanitizer"],
  nature: ["Insect repellent", "Sunscreen SPF 50+", "Binoculars", "Reusable water bottle"],
  relaxation: ["Comfortable loose clothes", "Book / kindle", "Eye mask"],
};

const UNIVERSAL = [
  { items: ["Passport / Aadhaar card", "PAN card (for hotel check-in)", "Printed booking confirmations", "Travel insurance document", "Emergency contact list"], category: "documents" },
  { items: ["Phone charger", "Power bank (10000 mAh+)", "Universal adapter", "Earphones / AirPods"], category: "electronics" },
  { items: ["Toothbrush & toothpaste", "Shampoo & conditioner", "Body wash", "Deodorant", "Moisturizer"], category: "toiletries" },
  { items: ["T-shirts (1 per day)", "Undergarments", "Comfortable walking shoes", "Casual footwear"], category: "clothing" },
];

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tripId = searchParams.get("tripId");
  if (!tripId) return NextResponse.json({ error: "tripId required" }, { status: 400 });

  const sqlite = new Database(DB_PATH);

  // Get trip cities and activity types
  const tripCities = sqlite.prepare(`
    SELECT DISTINCT c.name, c.state FROM stops s
    JOIN cities c ON c.id = s.city_id
    WHERE s.trip_id = ?
  `).all(tripId) as { name: string; state: string }[];

  const actTypes = sqlite.prepare(`
    SELECT DISTINCT a.type FROM stop_activities sa
    JOIN stops s ON s.id = sa.stop_id
    JOIN activities a ON a.id = sa.activity_id
    WHERE s.trip_id = ?
  `).all(tripId) as { type: string }[];

  const trip = sqlite.prepare("SELECT start_date, end_date FROM trips WHERE id = ?").get(tripId) as { start_date: string; end_date: string } | undefined;
  sqlite.close();

  // Build suggestions
  const suggestions: { label: string; category: string; reason: string }[] = [];

  // Universal items
  for (const group of UNIVERSAL) {
    for (const item of group.items) {
      suggestions.push({ label: item, category: group.category, reason: "Essential for all trips" });
    }
  }

  // City-specific
  for (const city of tripCities) {
    const cityRules = PACKING_RULES[city.name] || PACKING_RULES[city.state] || [];
    for (const rule of cityRules) {
      for (const item of rule.items) {
        if (!suggestions.find(s => s.label === item)) {
          suggestions.push({ label: item, category: rule.category, reason: `Recommended for ${city.name}` });
        }
      }
    }
  }

  // Activity-specific
  for (const { type } of actTypes) {
    const typeItems = TYPE_PACKING[type] || [];
    for (const item of typeItems) {
      if (!suggestions.find(s => s.label === item)) {
        suggestions.push({ label: item, category: "general", reason: `For ${type} activities` });
      }
    }
  }

  // Duration-based
  if (trip?.start_date && trip?.end_date) {
    const days = Math.ceil((new Date(trip.end_date).getTime() - new Date(trip.start_date).getTime()) / 86400000);
    if (days >= 7) {
      suggestions.push({ label: "Laundry bag", category: "general", reason: "For long trips" });
      suggestions.push({ label: "Travel clothesline", category: "general", reason: "For long trips" });
    }
  }

  return NextResponse.json({ suggestions });
}
