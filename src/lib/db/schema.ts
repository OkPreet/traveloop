import { sql } from "drizzle-orm";
import {
  integer,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

// ── Users ──────────────────────────────────────────────────
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password"),
  image: text("image"),
  role: text("role").notNull().default("user"), // "user" | "admin"
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// ── Cities ─────────────────────────────────────────────────
export const cities = sqliteTable("cities", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  lat: real("lat"),
  lng: real("lng"),
  costIndex: real("cost_index").default(1.0), // relative cost (0.5 = cheap, 2.0 = expensive)
  popularityScore: integer("popularity_score").default(50),
  continent: text("continent"),
});

// ── Activities ─────────────────────────────────────────────
export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // "adventure" | "culture" | "food" | "relaxation" | "shopping" | "nature"
  cityId: text("city_id").references(() => cities.id, { onDelete: "cascade" }),
  cost: real("cost").default(0),
  durationHours: real("duration_hours").default(1),
  description: text("description"),
  imageUrl: text("image_url"),
});

// ── Trips ──────────────────────────────────────────────────
export const trips = sqliteTable("trips", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  startDate: text("start_date"),
  endDate: text("end_date"),
  coverImage: text("cover_image"),
  status: text("status").notNull().default("upcoming"), // "ongoing" | "upcoming" | "completed"
  totalBudget: real("total_budget").default(0),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

// ── Stops ──────────────────────────────────────────────────
export const stops = sqliteTable("stops", {
  id: text("id").primaryKey(),
  tripId: text("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  cityId: text("city_id").references(() => cities.id),
  dayNumber: integer("day_number").notNull().default(1),
  orderIndex: integer("order_index").notNull().default(0),
  notes: text("notes"),
  accommodationCost: real("accommodation_cost").default(0),
  transportCost: real("transport_cost").default(0),
});

// ── StopActivities (junction) ───────────────────────────────
export const stopActivities = sqliteTable("stop_activities", {
  id: text("id").primaryKey(),
  stopId: text("stop_id").notNull().references(() => stops.id, { onDelete: "cascade" }),
  activityId: text("activity_id").references(() => activities.id),
  scheduledTime: text("scheduled_time"),
  customName: text("custom_name"),
  customCost: real("custom_cost"),
  notes: text("notes"),
});

// ── ExpectedCosts ──────────────────────────────────────────
export const expectedCosts = sqliteTable("expected_costs", {
  id: text("id").primaryKey(),
  tripId: text("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  category: text("category").notNull(), // "transport" | "stay" | "activities" | "meals" | "other"
  amount: real("amount").notNull().default(0),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// ── ChecklistItems ─────────────────────────────────────────
export const checklistItems = sqliteTable("checklist_items", {
  id: text("id").primaryKey(),
  tripId: text("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  isChecked: integer("is_checked", { mode: "boolean" }).notNull().default(false),
  category: text("category").default("general"), // "documents" | "clothing" | "electronics" | "toiletries" | "general"
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// ── Notes ──────────────────────────────────────────────────
export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  tripId: text("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  dayNumber: integer("day_number"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

// ── PublicShares ───────────────────────────────────────────
export const publicShares = sqliteTable("public_shares", {
  id: text("id").primaryKey(),
  tripId: text("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  shareToken: text("share_token").notNull().unique(),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  expiresAt: text("expires_at"),
});

// ── Community Posts ────────────────────────────────────────
export const communityPosts = sqliteTable("community_posts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tripId: text("trip_id").references(() => trips.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  cityId: text("city_id").references(() => cities.id),
  likesCount: integer("likes_count").default(0),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});
