'use client';

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Doughnut, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement, Title
} from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

interface Cost { id: string; category: string; amount: number; notes: string; }
interface Trip { id: string; title: string; total_budget: number; }

const CATEGORIES = ["transport", "stay", "activities", "meals", "other"];
const CAT_ICONS: Record<string, string> = { transport: "✈️", stay: "🏨", activities: "🎯", meals: "🍽️", other: "📦" };
const CAT_COLORS: Record<string, string> = {
  transport: "#6C63FF", stay: "#FF6B6B", activities: "#43D9AD",
  meals: "#FFB84C", other: "#A7A9BE"
};

export default function BudgetPage() {
  const { id } = useParams() as { id: string };
  const [trip, setTrip] = useState<Trip | null>(null);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [category, setCategory] = useState("transport");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const fetchData = useCallback(async () => {
    const [tripRes, costsRes] = await Promise.all([
      fetch(`/api/trips/${id}`),
      fetch(`/api/costs?tripId=${id}`)
    ]);
    const tripData = await tripRes.json();
    const costsData = await costsRes.json();
    setTrip(tripData.trip);
    setCosts(costsData.costs || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const addCost = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    const res = await fetch("/api/costs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId: id, category, amount: parseFloat(amount), notes }),
    });
    const data = await res.json();
    if (data.cost) setCosts((prev) => [...prev, data.cost]);
    setAmount(""); setNotes("");
    setAdding(false);
  };

  const deleteCost = async (costId: string) => {
    await fetch("/api/costs", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ costId }) });
    setCosts((prev) => prev.filter((c) => c.id !== costId));
  };

  const totalSpent = costs.reduce((sum, c) => sum + c.amount, 0);
  const budget = trip?.total_budget || 0;
  const remaining = budget - totalSpent;

  const catTotals = CATEGORIES.reduce((acc: Record<string, number>, cat) => {
    acc[cat] = costs.filter((c) => c.category === cat).reduce((s, c) => s + c.amount, 0);
    return acc;
  }, {});

  const doughnutData = {
    labels: CATEGORIES.filter((c) => catTotals[c] > 0).map((c) => c.charAt(0).toUpperCase() + c.slice(1)),
    datasets: [{
      data: CATEGORIES.filter((c) => catTotals[c] > 0).map((c) => catTotals[c]),
      backgroundColor: CATEGORIES.filter((c) => catTotals[c] > 0).map((c) => CAT_COLORS[c]),
      borderWidth: 2,
      borderColor: "#1A1927",
    }],
  };

  const barData = {
    labels: CATEGORIES.map((c) => c.charAt(0).toUpperCase() + c.slice(1)),
    datasets: [{
      label: "Spent ($)",
      data: CATEGORIES.map((c) => catTotals[c]),
      backgroundColor: CATEGORIES.map((c) => CAT_COLORS[c] + "BB"),
      borderColor: CATEGORIES.map((c) => CAT_COLORS[c]),
      borderWidth: 2,
      borderRadius: 6,
    }],
  };

  const chartOpts = {
    responsive: true,
    plugins: { legend: { labels: { color: "#A7A9BE" } } },
    scales: { x: { ticks: { color: "#A7A9BE" }, grid: { color: "rgba(255,255,255,0.05)" } }, y: { ticks: { color: "#A7A9BE" }, grid: { color: "rgba(255,255,255,0.05)" } } },
  };

  if (loading) return <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading...</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">💰 Budget & Cost Breakdown</h1>
          <p className="page-subtitle">{trip?.title}</p>
        </div>
        <Link href={`/trips/${id}`} className="btn btn-secondary">← Back to Trip</Link>
      </div>

      {/* Summary cards */}
      <div className="grid-cols-3 mb-2">
        {[
          { label: "Total Budget", value: budget > 0 ? `$${budget.toLocaleString()}` : "—", color: "primary" },
          { label: "Total Spent", value: `$${totalSpent.toLocaleString()}`, color: "accent" },
          { label: budget > 0 ? (remaining >= 0 ? "Remaining" : "Over Budget") : "Total Costs", value: budget > 0 ? `$${Math.abs(remaining).toLocaleString()}` : `$${totalSpent.toLocaleString()}`, color: remaining >= 0 ? "success" : "accent" },
        ].map((s) => (
          <div key={s.label} className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: `var(--${s.color === "primary" ? "primary-light" : s.color === "accent" ? "accent" : "success"})` }}>{s.value}</div>
            <div className="text-sm text-muted mt-1">{s.label}</div>
            {budget > 0 && s.label === "Total Spent" && (
              <div style={{ marginTop: "0.75rem" }}>
                <div style={{ height: 6, borderRadius: 3, background: "var(--bg-input)", overflow: "hidden" }}>
                  <div style={{ height: "100%", borderRadius: 3, background: totalSpent > budget ? "var(--accent)" : "var(--gradient-primary)", width: `${Math.min((totalSpent / budget) * 100, 100)}%`, transition: "width 0.6s ease" }} />
                </div>
                <div className="text-xs text-muted mt-1">{budget > 0 ? Math.min(Math.round((totalSpent / budget) * 100), 100) : 0}% used</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.5rem" }}>
        {/* Doughnut chart */}
        {costs.length > 0 && (
          <div className="card">
            <h3 className="mb-2" style={{ fontSize: "0.95rem", fontWeight: 700 }}>Spending by Category</h3>
            <div style={{ maxWidth: 280, margin: "0 auto" }}>
              <Doughnut data={doughnutData} options={{ responsive: true, plugins: { legend: { labels: { color: "#A7A9BE" } } } }} />
            </div>
          </div>
        )}

        {/* Bar chart */}
        {costs.length > 0 && (
          <div className="card">
            <h3 className="mb-2" style={{ fontSize: "0.95rem", fontWeight: 700 }}>Category Breakdown</h3>
            <Bar data={barData} options={chartOpts} />
          </div>
        )}
      </div>

      {/* Add cost form */}
      <div className="card mb-2">
        <h3 style={{ fontWeight: 700, marginBottom: "1rem" }}>+ Add Cost Entry</h3>
        <form onSubmit={addCost} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr auto", gap: "0.75rem", alignItems: "end" }}>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select id="budget-category" className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CAT_ICONS[c]} {c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Amount (USD)</label>
            <input id="budget-amount" type="number" className="form-input" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} min="0" step="0.01" required />
          </div>
          <div className="form-group">
            <label className="form-label">Notes (optional)</label>
            <input id="budget-notes" type="text" className="form-input" placeholder="e.g. Flight tickets" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <button id="budget-add-btn" type="submit" className="btn btn-primary" disabled={adding || !amount}>
            {adding ? "…" : "+ Add"}
          </button>
        </form>
      </div>

      {/* Cost list */}
      {CATEGORIES.map((cat) => {
        const catCosts = costs.filter((c) => c.category === cat);
        if (catCosts.length === 0) return null;
        return (
          <div key={cat} className="mb-2">
            <div className="status-section-title">
              <span>{CAT_ICONS[cat]}</span> {cat.charAt(0).toUpperCase() + cat.slice(1)}
              <span className="badge badge-primary">${catTotals[cat].toLocaleString()}</span>
            </div>
            {catCosts.map((cost) => (
              <div key={cost.id} className="card-flat" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", marginBottom: "0.5rem" }}>
                <div>
                  <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>${cost.amount.toLocaleString()}</span>
                  {cost.notes && <span style={{ marginLeft: "0.75rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>{cost.notes}</span>}
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => deleteCost(cost.id)} id={`delete-cost-${cost.id}`}>✕</button>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
