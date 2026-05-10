'use client';

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import styles from "./checklist.module.css";

interface Item { id: string; label: string; is_checked: boolean; category: string; }
interface Suggestion { label: string; category: string; reason: string; }

const CATEGORIES = ["documents", "clothing", "electronics", "toiletries", "general"];
const CAT_ICONS: Record<string, string> = { documents: "📄", clothing: "👗", electronics: "💻", toiletries: "🧴", general: "📦" };

const DEFAULT_ITEMS: Record<string, string[]> = {
  documents: ["Passport", "Aadhaar Card", "Travel Insurance", "Booking confirmations"],
  clothing: ["T-shirts", "Pants/shorts", "Jacket", "Comfortable walking shoes", "Flip flops"],
  electronics: ["Phone charger", "Power bank", "Universal adapter"],
  toiletries: ["Toothbrush", "Sunscreen", "Shampoo", "Deodorant", "Hand sanitizer"],
};

export default function ChecklistPage() {
  const { id } = useParams() as { id: string };
  const [items, setItems] = useState<Item[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [newCat, setNewCat] = useState("general");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const fetchItems = useCallback(async () => {
    const [itemsRes, suggRes] = await Promise.all([
      fetch(`/api/checklist?tripId=${id}`),
      fetch(`/api/packing-suggestions?tripId=${id}`)
    ]);
    const itemsData = await itemsRes.json();
    const suggData = await suggRes.json();
    setItems(itemsData.items || []);
    setSuggestions(suggData.suggestions || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const addItem = async (label: string, category = newCat) => {
    setAdding(true);
    const res = await fetch("/api/checklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId: id, label, category }),
    });
    const data = await res.json();
    if (data.item) setItems((prev) => [...prev, data.item]);
    setNewLabel(""); setAdding(false);
  };

  const toggleItem = async (itemId: string, current: boolean) => {
    setItems((prev) => prev.map((i) => i.id === itemId ? { ...i, is_checked: !current } : i));
    await fetch("/api/checklist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, isChecked: !current }),
    });
  };

  const deleteItem = async (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    await fetch("/api/checklist", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId }) });
  };

  const seedCategory = async (cat: string) => {
    const defaults = DEFAULT_ITEMS[cat] || [];
    for (const label of defaults) {
      if (!items.find((i) => i.label === label)) await addItem(label, cat);
    }
  };

  const addAllSuggestions = async () => {
    const unadded = suggestions.filter(s => !items.some(i => i.label.toLowerCase() === s.label.toLowerCase()));
    for (const s of unadded) {
      await addItem(s.label, s.category);
    }
  };

  const checked = items.filter((i) => i.is_checked).length;
  const progress = items.length > 0 ? Math.round((checked / items.length) * 100) : 0;

  if (loading) return <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading...</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">☑ Packing Checklist & Smart Suggestions</h1>
          <p className="page-subtitle">{checked} of {items.length} items packed</p>
        </div>
        <Link href={`/trips/${id}`} className="btn btn-secondary">← Back to Trip</Link>
      </div>

      {/* Progress bar */}
      {items.length > 0 && (
        <div className={styles.progressCard}>
          <div className={styles.progressHeader}>
            <span>Packing Progress</span>
            <span className={styles.progressPct}>{progress}%</span>
          </div>
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${progress}%` }} />
          </div>
          {progress === 100 && <p className={styles.packingDone}>🎉 All packed! Ready to go!</p>}
        </div>
      )}

      {/* Smart Packing Suggestions Grid */}
      {suggestions.length > 0 && (
        <div className="card mb-2" style={{ border: "1px solid rgba(108, 99, 255, 0.25)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>🧠</span> Smart Indian Packing Suggestions
            </h3>
            <button className="btn btn-primary btn-sm" onClick={addAllSuggestions} id="add-all-sugg-btn">
              + Add All Suggestions
            </button>
          </div>
          <p className="text-sm text-muted mb-2">Based on your selected stops, season, and activities, here are recommendations:</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "0.75rem" }}>
            {suggestions.map((s, idx) => {
              const alreadyAdded = items.some(i => i.label.toLowerCase() === s.label.toLowerCase());
              return (
                <div key={idx} style={{ padding: "0.75rem", background: "var(--bg-input)", border: "1px solid var(--border)", borderRadius: "var(--radius-md)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <span>{CAT_ICONS[s.category] || "📦"}</span>
                      {s.label}
                    </div>
                    <div style={{ fontSize: "0.7rem", color: "var(--primary-light)", marginTop: "0.125rem" }}>{s.reason}</div>
                  </div>
                  <button
                    className={`btn btn-sm ${alreadyAdded ? "btn-secondary" : "btn-primary"}`}
                    onClick={() => !alreadyAdded && addItem(s.label, s.category)}
                    disabled={alreadyAdded}
                    id={`add-sugg-${idx}`}
                  >
                    {alreadyAdded ? "Added" : "+ Add"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add item */}
      <div className="card mb-2">
        <h3 style={{ fontWeight: 700, marginBottom: "1rem" }}>+ Add Item Manually</h3>
        <form onSubmit={(e) => { e.preventDefault(); if (newLabel) addItem(newLabel); }} style={{ display: "flex", gap: "0.75rem" }}>
          <input id="checklist-label" type="text" className="form-input" placeholder="Item name..." value={newLabel} onChange={(e) => setNewLabel(e.target.value)} style={{ flex: 1 }} />
          <select id="checklist-category" className="form-select" value={newCat} onChange={(e) => setNewCat(e.target.value)} style={{ width: "auto" }}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CAT_ICONS[c]} {c}</option>)}
          </select>
          <button id="checklist-add-btn" type="submit" className="btn btn-primary" disabled={adding || !newLabel}>Add</button>
        </form>

        <div style={{ marginTop: "1rem" }}>
          <p className="text-sm text-muted mb-1">Quick fill from defaults:</p>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {Object.keys(DEFAULT_ITEMS).map((cat) => (
              <button key={cat} className="btn btn-ghost btn-sm" onClick={() => seedCategory(cat)} id={`seed-${cat}`}>
                {CAT_ICONS[cat]} {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Items by category */}
      {CATEGORIES.map((cat) => {
        const catItems = items.filter((i) => i.category === cat);
        if (catItems.length === 0) return null;
        const catChecked = catItems.filter((i) => i.is_checked).length;
        return (
          <div key={cat} className={styles.catGroup}>
            <div className="status-section-title">
              <span>{CAT_ICONS[cat]}</span>
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
              <span className="badge badge-muted">{catChecked}/{catItems.length}</span>
            </div>
            {catItems.map((item) => (
              <div key={item.id} className={`${styles.checkItem} ${item.is_checked ? styles.checkItemDone : ""}`} id={`check-${item.id}`}>
                <button
                  className={styles.checkbox}
                  onClick={() => toggleItem(item.id, item.is_checked)}
                  id={`toggle-${item.id}`}
                  aria-label={`Toggle ${item.label}`}
                >
                  {item.is_checked ? "✓" : ""}
                </button>
                <span className={styles.itemLabel}>{item.label}</span>
                <button className="btn btn-ghost btn-sm btn-icon" onClick={() => deleteItem(item.id)} id={`del-check-${item.id}`}>✕</button>
              </div>
            ))}
          </div>
        );
      })}

      {items.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🧳</div>
          <p className="empty-state-title">Nothing to pack yet</p>
          <p className="empty-state-text">Add items or use smart suggestions to get started</p>
        </div>
      )}
    </div>
  );
}
