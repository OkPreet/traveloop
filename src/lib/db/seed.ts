import Database from "better-sqlite3";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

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
const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

// ── Create Tables ──────────────────────────────────────────
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT,
    image TEXT,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS cities (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'India',
    state TEXT,
    description TEXT,
    image_url TEXT,
    lat REAL,
    lng REAL,
    cost_index REAL DEFAULT 1.0,
    popularity_score INTEGER DEFAULT 50,
    continent TEXT DEFAULT 'Asia',
    best_season TEXT
  );

  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    city_id TEXT REFERENCES cities(id) ON DELETE CASCADE,
    cost REAL DEFAULT 0,
    duration_hours REAL DEFAULT 1,
    description TEXT,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS trips (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    start_date TEXT,
    end_date TEXT,
    cover_image TEXT,
    status TEXT NOT NULL DEFAULT 'upcoming',
    total_budget REAL DEFAULT 0,
    is_finalized INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stops (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    city_id TEXT REFERENCES cities(id),
    day_number INTEGER NOT NULL DEFAULT 1,
    order_index INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    accommodation_cost REAL DEFAULT 0,
    transport_cost REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS stop_activities (
    id TEXT PRIMARY KEY,
    stop_id TEXT NOT NULL REFERENCES stops(id) ON DELETE CASCADE,
    activity_id TEXT REFERENCES activities(id),
    scheduled_time TEXT,
    custom_name TEXT,
    custom_cost REAL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS expected_costs (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS checklist_items (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    is_checked INTEGER NOT NULL DEFAULT 0,
    category TEXT DEFAULT 'general',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    day_number INTEGER,
    note_type TEXT DEFAULT 'general',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS hotel_stays (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    city_id TEXT REFERENCES cities(id),
    hotel_name TEXT NOT NULL,
    check_in_date TEXT,
    check_out_date TEXT,
    check_in_time TEXT,
    check_out_time TEXT,
    cost_per_night REAL DEFAULT 0,
    total_nights INTEGER DEFAULT 1,
    room_type TEXT,
    confirmation_number TEXT,
    address TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS public_shares (
    id TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    share_token TEXT NOT NULL UNIQUE,
    is_public INTEGER DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT
  );

  CREATE TABLE IF NOT EXISTS community_posts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    trip_id TEXT REFERENCES trips(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    city_id TEXT REFERENCES cities(id),
    total_cost REAL DEFAULT 0,
    duration_days INTEGER DEFAULT 0,
    likes_count INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Clear old cities/activities if we want to expand completely safely
sqlite.exec("PRAGMA foreign_keys = OFF; DELETE FROM activities; DELETE FROM cities; PRAGMA foreign_keys = ON;");

console.log("🇮🇳 Seeding 30 iconic Indian cities and local activities...");

const cities = [
  { name: "New Delhi", state: "Delhi", lat: 28.6139, lng: 77.2090, cost: 0.7, pop: 95, season: "Oct–Mar", desc: "India's capital — Mughal monuments, street food paradise, and political heart.", img: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800" },
  { name: "Mumbai", state: "Maharashtra", lat: 19.0760, lng: 72.8777, cost: 0.9, pop: 94, season: "Nov–Feb", desc: "City of dreams — Bollywood, colonial heritage, and coastal energy.", img: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800" },
  { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873, cost: 0.5, pop: 92, season: "Oct–Mar", desc: "The Pink City — royal palaces, colorful bazaars, and desert culture.", img: "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800" },
  { name: "Goa", state: "Goa", lat: 15.2993, lng: 74.1240, cost: 0.6, pop: 93, season: "Nov–Feb", desc: "Golden beaches, Portuguese heritage, seafood, and vibrant nightlife.", img: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800" },
  { name: "Agra", state: "Uttar Pradesh", lat: 27.1767, lng: 78.0081, cost: 0.4, pop: 91, season: "Oct–Mar", desc: "Home of the Taj Mahal — one of the world's most iconic monuments.", img: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800" },
  { name: "Varanasi", state: "Uttar Pradesh", lat: 25.3176, lng: 82.9739, cost: 0.4, pop: 89, season: "Oct–Mar", desc: "World's oldest living city — sacred ghats, rituals, and spiritual awakening.", img: "https://images.unsplash.com/photo-1561361058-c24cecae35ca?w=800" },
  { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, cost: 0.5, pop: 86, season: "Oct–Feb", desc: "City of Joy — art, literature, colonial architecture, and fish curry.", img: "https://images.unsplash.com/photo-1558431382-27e303142255?w=800" },
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, cost: 0.8, pop: 85, season: "Year-round", desc: "India's Silicon Valley — gardens, breweries, and tech culture.", img: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=800" },
  { name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673, cost: 0.5, pop: 87, season: "Sep–Mar", desc: "Gateway to Kerala — backwaters, spice markets, and Chinese fishing nets.", img: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800" },
  { name: "Hyderabad", state: "Telangana", lat: 17.3850, lng: 78.4867, cost: 0.6, pop: 84, season: "Oct–Feb", desc: "City of Nizams — biryani, pearls, Charminar, and tech parks.", img: "https://images.unsplash.com/photo-1569569970363-df7b6160d111?w=800" },
  { name: "Rishikesh", state: "Uttarakhand", lat: 30.0869, lng: 78.2676, cost: 0.4, pop: 88, season: "Sep–Jun", desc: "Yoga capital of the world — Himalayan adventure, river rafting, and ashrams.", img: "https://images.unsplash.com/photo-1591018653517-3b2b44db0a60?w=800" },
  { name: "Leh", state: "Ladakh", lat: 34.1526, lng: 77.5771, cost: 0.6, pop: 90, season: "Jun–Sep", desc: "High-altitude desert — monasteries, moonscapes, and world-class trekking.", img: "https://images.unsplash.com/photo-1600699702987-f5ae4a846aa2?w=800" },
  { name: "Udaipur", state: "Rajasthan", lat: 24.5854, lng: 73.7125, cost: 0.5, pop: 88, season: "Sep–Mar", desc: "City of Lakes — romantic palaces, island hotels, and Rajput grandeur.", img: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800" },
  { name: "Shimla", state: "Himachal Pradesh", lat: 31.1048, lng: 77.1734, cost: 0.5, pop: 83, season: "Mar–Jun, Dec–Jan", desc: "Queen of Hills — colonial charm, apple orchards, and Himalayan views.", img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800" },
  { name: "Mysuru", state: "Karnataka", lat: 12.2958, lng: 76.6394, cost: 0.4, pop: 82, season: "Sep–Mar", desc: "City of Palaces — sandalwood, silk, Dasara festival, and royal heritage.", img: "https://images.unsplash.com/photo-1548013146-72479768bada?w=800" },
  
  // 15 New cities!
  { name: "Amritsar", state: "Punjab", lat: 31.6340, lng: 74.8723, cost: 0.4, pop: 89, season: "Oct–Mar", desc: "Spiritual hub of Sikhism — home to the magnificent Golden Temple and delicious kulcha food.", img: "https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=800" },
  { name: "Srinagar", state: "Jammu and Kashmir", lat: 34.0837, lng: 74.7973, cost: 0.6, pop: 91, season: "Apr–Oct", desc: "Paradise on Earth — Dal Lake shikaras, floating gardens, and Mughal gardens.", img: "https://images.unsplash.com/photo-1566228015668-4c45dbc4e2f5?w=800" },
  { name: "Munnar", state: "Kerala", lat: 10.0889, lng: 77.0595, cost: 0.5, pop: 88, season: "Sep–May", desc: "Stunning hill station — sprawling tea estates, misty valleys, and cascading waterfalls.", img: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800" },
  { name: "Pondicherry", state: "Puducherry", lat: 11.9416, lng: 79.8083, cost: 0.5, pop: 87, season: "Oct–Mar", desc: "French Riviera of the East — yellow colonial mansions, chic cafes, and Auroville.", img: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800" },
  { name: "Manali", state: "Himachal Pradesh", lat: 32.2396, lng: 77.1887, cost: 0.5, pop: 92, season: "Oct–Jun", desc: "Adventure capital — Solang Valley skiing, paragliding, and snow-capped peaks.", img: "https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=800" },
  { name: "Alleppey", state: "Kerala", lat: 9.4981, lng: 76.3388, cost: 0.6, pop: 89, season: "Nov–Feb", desc: "Venice of the East — gorgeous houseboat cruises through lazy palm-fringed backwaters.", img: "https://images.unsplash.com/photo-1593693411515-c202e974eb8e?w=800" },
  { name: "Hampi", state: "Karnataka", lat: 15.3350, lng: 76.4600, cost: 0.4, pop: 86, season: "Oct–Mar", desc: "Stone-age ruins — boulder-strewn landscapes and ancient Vijayanagara empires.", img: "https://images.unsplash.com/photo-1600100397608-f010e60898eb?w=800" },
  { name: "Khajuraho", state: "Madhya Pradesh", lat: 24.8318, lng: 79.9199, cost: 0.4, pop: 81, season: "Oct–Mar", desc: "Ancient sculptures — UNESCO temple complex famous for Nagara-style architecture and fine carvings.", img: "https://images.unsplash.com/photo-1608958416735-645ff72d3f45?w=800" },
  { name: "Darjeeling", state: "West Bengal", lat: 27.0410, lng: 88.2627, cost: 0.5, pop: 88, season: "Mar–Jun, Oct–Dec", desc: "Land of tea gardens — Toy Train rides, gorgeous sunrise over Kanchenjunga peaks.", img: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800" },
  { name: "Gangtok", state: "Sikkim", lat: 27.3314, lng: 88.6138, cost: 0.5, pop: 85, season: "Oct–Jun", desc: "Himalayan beauty — pristine monasteries, cable cars, and alpine high-altitude lakes.", img: "https://images.unsplash.com/photo-1616388968889-13833d7350cb?w=800" },
  { name: "Jaisalmer", state: "Rajasthan", lat: 26.9157, lng: 70.9083, cost: 0.5, pop: 87, season: "Oct–Mar", desc: "The Golden City — sand dune safaris, sandstone forts, and royal desert camps.", img: "https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=800" },
  { name: "Ooty", state: "Tamil Nadu", lat: 11.4102, lng: 76.6950, cost: 0.5, pop: 84, season: "Oct–Jun", desc: "Nilgiri charm — towering eucalyptus forests, botanic gardens, and toy train ride.", img: "https://images.unsplash.com/photo-1590053424756-6f145e3b3bc0?w=800" },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, cost: 0.6, pop: 83, season: "Nov–Feb", desc: "Gateway to the South — massive Marina beach, Carnatic music, and filter coffee culture.", img: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800" },
  { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, cost: 0.6, pop: 82, season: "Oct–Mar", desc: "Cultural capital — Shaniwar Wada forts, young college vibes, and Sahyadri trekking.", img: "https://images.unsplash.com/photo-1601932338085-f0101b0b533e?w=800" },
  { name: "Madurai", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198, cost: 0.4, pop: 85, season: "Oct–Mar", desc: "Athens of the East — famous Meenakshi Amman Temple and jasmine fragrance.", img: "https://images.unsplash.com/photo-1590050811259-ff3411ab5e54?w=800" }
];

const insertCity = sqlite.prepare(`
  INSERT OR IGNORE INTO cities (id, name, country, state, description, image_url, lat, lng, cost_index, popularity_score, continent, best_season)
  VALUES (?, ?, 'India', ?, ?, ?, ?, ?, ?, ?, 'Asia', ?)
`);

const cityIds: Record<string, string> = {};
sqlite.transaction(() => {
  for (const c of cities) {
    const id = uuidv4();
    cityIds[c.name] = id;
    insertCity.run(id, c.name, c.state, c.desc, c.img, c.lat, c.lng, c.cost, c.pop, c.season);
  }
})();

// ── Seed Activities ──────────────────────────────────────
const acts = [
  // New Delhi
  { city: "New Delhi", name: "Red Fort Tour", type: "culture", cost: 600, dur: 2.5, desc: "Explore the massive red sandstone walls of the Mughal capital, a UNESCO World Heritage Site." },
  { city: "New Delhi", name: "Chandni Chowk Food Crawl", type: "food", cost: 500, dur: 3, desc: "Sample crispy parathas, hot jalebis, and spiced dahi bhallas in Delhi's historical alleys." },
  { city: "New Delhi", name: "Lotus Temple Meditations", type: "relaxation", cost: 0, dur: 1.5, desc: "Sit in silence inside the stunning white marble flower building of Bahá'í faith." },
  
  // Mumbai
  { city: "Mumbai", name: "Marine Drive Sunset Walk", type: "relaxation", cost: 0, dur: 2, desc: "Watch the sun sink below the ocean alongside Mumbai's famous Queen's Necklace drive." },
  { city: "Mumbai", name: "Elephanta Caves Ferry Ride", type: "culture", cost: 600, dur: 4, desc: "Take a harbor cruise to rock-cut cave temples dedicated to Shiva on an offshore island." },
  { city: "Mumbai", name: "Vada Pav Tasting Trail", type: "food", cost: 250, dur: 1.5, desc: "Bite into Mumbai's absolute favorite street burger at iconic historical stalls." },

  // Jaipur
  { city: "Jaipur", name: "Amber Fort Expedition", type: "culture", cost: 500, dur: 3, desc: "Ride or trek up to the massive Rajput palace fortress with spectacular mirror corridors." },
  { city: "Jaipur", name: "Hawa Mahal Sunset Photo", type: "culture", cost: 200, dur: 1, desc: "Gaze at the 953 miniature windows designed for royal ladies to view street life." },

  // Goa
  { city: "Goa", name: "Scuba Diving & Watersports", type: "adventure", cost: 1800, dur: 4, desc: "Dive with coral fish off Grand Island and speed on jet skis along Calangute." },
  { city: "Goa", name: "Spice Plantation Lunch", type: "nature", cost: 800, dur: 3, desc: "Walk through vanilla and cardamon groves with traditional buffet on banana leaves." },

  // Amritsar
  { city: "Amritsar", name: "Golden Temple Langar Ceremony", type: "culture", cost: 0, dur: 3, desc: "Participate in or volunteer at the world's largest free community kitchen, serving 100k daily." },
  { city: "Amritsar", name: "Wagah Border Parade", type: "culture", cost: 0, dur: 3, desc: "Watch the high-stepping, energetic patriotic border closing ceremony between India and Pakistan." },
  { city: "Amritsar", name: "Amritsari Kulcha Breakfast", type: "food", cost: 200, dur: 1.5, desc: "Indulge in crispy, butter-dripping clay-oven baked bread stuffed with potato and paneer." },

  // Srinagar
  { city: "Srinagar", name: "Dal Lake Shikara Ride", type: "relaxation", cost: 500, dur: 2, desc: "Gently float past floating vegetable markets and wooden houseboats in a decorated gondola." },
  { city: "Srinagar", name: "Shalimar Mughal Gardens Walk", type: "nature", cost: 100, dur: 2, desc: "Walk through Akbar's tiered gardens with cascading waterfalls and giant Chinar trees." },

  // Munnar
  { city: "Munnar", name: "Tea Garden Estate Trek", type: "nature", cost: 300, dur: 3, desc: "Hike through lush green rolling hills of manicured tea shrubs shrouded in mountain mist." },
  { city: "Munnar", name: "Eravikulam National Park Safari", type: "nature", cost: 400, dur: 4, desc: "Spot the endangered Nilgiri Tahr mountain goats amidst alpine grassland." },

  // Pondicherry
  { city: "Pondicherry", name: "French Quarter Bicycle Tour", type: "culture", cost: 300, dur: 2.5, desc: "Cycle past pastel-pink colonial gates, boutique stores, and ocean boardwalks." },
  { city: "Pondicherry", name: "Auroville Matrimandir Meditation", type: "relaxation", cost: 0, dur: 3, desc: "Visit the massive golden sphere dedicated to human unity and silent meditation." },

  // Manali
  { city: "Manali", name: "Solang Valley Paragliding", type: "adventure", cost: 2200, dur: 3, desc: "Slay the skies and view snow-covered Himalayan peaks with a tandem glider pilot." },
  { city: "Manali", name: "Hadimba Temple Forest Walk", type: "culture", cost: 0, dur: 1.5, desc: "Walk among towering cedar trees to a 16th-century wooden pagoda temple." },

  // Alleppey
  { city: "Alleppey", name: "Overnight Houseboat Cruise", type: "relaxation", cost: 5500, dur: 20, desc: "Eat fresh fish curry cooked onboard while floating along lazy backwater channels." },
  { city: "Alleppey", name: "Kayak through Village Canals", type: "adventure", cost: 800, dur: 3, desc: "Paddle under low coconut trees and interact with local duck-farmers." },

  // Hampi
  { city: "Hampi", name: "Coracle Boat Ride on Tungabhadra", type: "adventure", cost: 300, dur: 1.5, desc: "Spin along the river currents in a traditional round woven-basket boat." },
  { city: "Hampi", name: "Virupaksha Temple Boulders Hike", type: "culture", cost: 100, dur: 3, desc: "Climb giant rocks at sunset to view the iconic Gopuram tower and ruins." },

  // Jaisalmer
  { city: "Jaisalmer", name: "Thar Desert Camel Safari", type: "adventure", cost: 1200, dur: 5, desc: "Ride camels into the Sam sand dunes and watch traditional Rajasthani fire-dancers at camp." },
  { city: "Jaisalmer", name: "Jaisalmer Fort Walk", type: "culture", cost: 100, dur: 2.5, desc: "Explore the 'Golden Fort', a living fort where 3,000 residents still reside in stone houses." }
];

const insertAct = sqlite.prepare(`
  INSERT OR IGNORE INTO activities (id, name, type, city_id, cost, duration_hours, description)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

sqlite.transaction(() => {
  for (const a of acts) {
    const cityId = cityIds[a.city];
    if (cityId) insertAct.run(uuidv4(), a.name, a.type, cityId, a.cost, a.dur, a.desc);
  }
})();

// ── Seed Users ──────────────────────────────────────────────
const pw = bcrypt.hashSync("password123", 10);
const adminPw = bcrypt.hashSync("admin123", 10);

sqlite.prepare("INSERT OR IGNORE INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(uuidv4(), "Alex Wanderer", "demo@traveloop.com", pw, "user");
sqlite.prepare("INSERT OR IGNORE INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)").run(uuidv4(), "Traveloop Admin", "admin@traveloop.com", adminPw, "admin");

sqlite.close();
console.log("✅ 30 Indian cities & activities successfully re-seeded!");
