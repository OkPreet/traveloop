'use client';

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import styles from "./hotel.module.css";

interface Stay {
  id: string; hotel_name: string; city_name: string; state: string;
  check_in_date: string; check_out_date: string;
  check_in_time: string; check_out_time: string;
  cost_per_night: number; total_nights: number;
  room_type: string; confirmation_number: string; address: string; notes: string;
}
interface City { id: string; name: string; state: string; }

export default function HotelStaysPage() {
  const { id } = useParams() as { id: string };
  const [stays, setStays] = useState<Stay[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    cityId: "", hotelName: "", checkInDate: "", checkOutDate: "",
    checkInTime: "14:00", checkOutTime: "11:00",
    costPerNight: "", totalNights: "1", roomType: "Deluxe",
    confirmationNumber: "", address: "", notes: ""
  });

  const fetch_ = useCallback(async () => {
    const [staysRes, citiesRes] = await Promise.all([
      fetch(`/api/hotel-stays?tripId=${id}`),
      fetch(`/api/cities?limit=15`)
    ]);
    setStays((await staysRes.json()).stays || []);
    setCities((await citiesRes.json()).cities || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { fetch_(); }, [fetch_]);

  const totalCost = stays.reduce((s, h) => s + h.cost_per_night * h.total_nights, 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { tripId: id, cityId: form.cityId, hotelName: form.hotelName, checkInDate: form.checkInDate, checkOutDate: form.checkOutDate, checkInTime: form.checkInTime, checkOutTime: form.checkOutTime, costPerNight: parseFloat(form.costPerNight) || 0, totalNights: parseInt(form.totalNights) || 1, roomType: form.roomType, confirmationNumber: form.confirmationNumber, address: form.address, notes: form.notes };

    if (editId) {
      await fetch("/api/hotel-stays", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stayId: editId, ...body }) });
    } else {
      await fetch("/api/hotel-stays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    }
    setShowForm(false); setEditId(null);
    setForm({ cityId: "", hotelName: "", checkInDate: "", checkOutDate: "", checkInTime: "14:00", checkOutTime: "11:00", costPerNight: "", totalNights: "1", roomType: "Deluxe", confirmationNumber: "", address: "", notes: "" });
    fetch_();
  };

  const deleteStay = async (stayId: string) => {
    if (!confirm("Delete this hotel stay?")) return;
    await fetch("/api/hotel-stays", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stayId }) });
    setStays(prev => prev.filter(s => s.id !== stayId));
  };

  const startEdit = (stay: Stay) => {
    setEditId(stay.id);
    setForm({ cityId: "", hotelName: stay.hotel_name, checkInDate: stay.check_in_date || "", checkOutDate: stay.check_out_date || "", checkInTime: stay.check_in_time || "14:00", checkOutTime: stay.check_out_time || "11:00", costPerNight: String(stay.cost_per_night), totalNights: String(stay.total_nights), roomType: stay.room_type || "Deluxe", confirmationNumber: stay.confirmation_number || "", address: stay.address || "", notes: stay.notes || "" });
    setShowForm(true);
  };

  if (loading) return <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading...</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🏨 Hotel & Stay Notepad</h1>
          <p className="page-subtitle">Track all accommodations — check-in times, costs, and confirmations</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditId(null); }} id="add-stay-btn">+ Add Hotel Stay</button>
          <Link href={`/trips/${id}`} className="btn btn-secondary">← Back to Trip</Link>
        </div>
      </div>

      {/* Summary bar */}
      {stays.length > 0 && (
        <div className={styles.summaryBar}>
          <div className={styles.summaryItem}><span className={styles.summaryVal}>{stays.length}</span><span className={styles.summaryLabel}>Hotels</span></div>
          <div className={styles.summaryItem}><span className={styles.summaryVal}>{stays.reduce((s, h) => s + h.total_nights, 0)}</span><span className={styles.summaryLabel}>Nights</span></div>
          <div className={styles.summaryItem}><span className={styles.summaryVal}>₹{totalCost.toLocaleString("en-IN")}</span><span className={styles.summaryLabel}>Total Stay Cost</span></div>
          <Link href={`/trips/${id}/invoice`} className="btn btn-primary btn-sm" id="view-invoice-btn">📄 View Invoice</Link>
        </div>
      )}

      {/* Add/Edit form */}
      {showForm && (
        <div className={styles.formCard}>
          <h3 className={styles.formTitle}>{editId ? "✏ Edit Stay" : "🏨 Add Hotel Stay"}</h3>
          <form onSubmit={submit}>
            <div className={styles.formGrid}>
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Hotel Name *</label>
                <input id="hotel-name" type="text" className="form-input" placeholder="e.g. Taj Hotel & Convention Centre" value={form.hotelName} onChange={e => setForm(p => ({ ...p, hotelName: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <select id="hotel-city" className="form-select" value={form.cityId} onChange={e => setForm(p => ({ ...p, cityId: e.target.value }))}>
                  <option value="">Select city...</option>
                  {cities.map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Room Type</label>
                <select id="hotel-room" className="form-select" value={form.roomType} onChange={e => setForm(p => ({ ...p, roomType: e.target.value }))}>
                  {["Standard", "Deluxe", "Suite", "Super Deluxe", "Executive", "Presidential Suite", "Dormitory"].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Check-in Date</label>
                <input id="hotel-checkin-date" type="date" className="form-input" value={form.checkInDate} onChange={e => setForm(p => ({ ...p, checkInDate: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Check-in Time</label>
                <input id="hotel-checkin-time" type="time" className="form-input" value={form.checkInTime} onChange={e => setForm(p => ({ ...p, checkInTime: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Check-out Date</label>
                <input id="hotel-checkout-date" type="date" className="form-input" value={form.checkOutDate} onChange={e => setForm(p => ({ ...p, checkOutDate: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Check-out Time</label>
                <input id="hotel-checkout-time" type="time" className="form-input" value={form.checkOutTime} onChange={e => setForm(p => ({ ...p, checkOutTime: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Cost per Night (₹)</label>
                <input id="hotel-cost" type="number" className="form-input" placeholder="3500" value={form.costPerNight} onChange={e => setForm(p => ({ ...p, costPerNight: e.target.value }))} min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Total Nights</label>
                <input id="hotel-nights" type="number" className="form-input" value={form.totalNights} onChange={e => setForm(p => ({ ...p, totalNights: e.target.value }))} min="1" />
              </div>
              <div className="form-group">
                <label className="form-label">Confirmation Number</label>
                <input id="hotel-confirm" type="text" className="form-input" placeholder="e.g. BK2024XXXX" value={form.confirmationNumber} onChange={e => setForm(p => ({ ...p, confirmationNumber: e.target.value }))} />
              </div>
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Address</label>
                <input id="hotel-address" type="text" className="form-input" placeholder="Full hotel address" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} />
              </div>
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Notes</label>
                <textarea id="hotel-notes" className="form-textarea" rows={2} placeholder="Breakfast included, early check-in requested..." value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            {form.costPerNight && form.totalNights && (
              <div className={styles.costPreview}>
                <span>Subtotal: </span>
                <strong>₹{(parseFloat(form.costPerNight) * parseInt(form.totalNights)).toLocaleString("en-IN")}</strong>
                <span className="text-xs text-muted"> ({form.totalNights} nights × ₹{parseFloat(form.costPerNight).toLocaleString("en-IN")})</span>
              </div>
            )}
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "flex-end", marginTop: "1.25rem" }}>
              <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditId(null); }}>Cancel</button>
              <button id="hotel-submit" type="submit" className="btn btn-primary">{editId ? "Update Stay" : "Add Stay"}</button>
            </div>
          </form>
        </div>
      )}

      {/* Stay cards */}
      {stays.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🏨</div>
          <p className="empty-state-title">No hotel stays added yet</p>
          <p className="empty-state-text">Add your accommodations to track check-in times, costs, and booking details</p>
        </div>
      ) : (
        <div className={styles.stayList}>
          {stays.map(stay => (
            <div key={stay.id} className={styles.stayCard} id={`stay-${stay.id}`}>
              <div className={styles.stayLeft}>
                <div className={styles.stayIcon}>🏨</div>
                <div className={styles.stayInfo}>
                  <h3 className={styles.hotelName}>{stay.hotel_name}</h3>
                  <p className={styles.hotelCity}>{stay.city_name ? `${stay.city_name}, ${stay.state}` : ""} {stay.room_type && `· ${stay.room_type}`}</p>
                  {stay.address && <p className="text-xs text-muted">{stay.address}</p>}
                </div>
              </div>
              <div className={styles.stayMid}>
                <div className={styles.checkTime}>
                  <span className={styles.checkLabel}>CHECK-IN</span>
                  <span className={styles.checkDate}>{stay.check_in_date || "—"}</span>
                  <span className={styles.checkHour}>{stay.check_in_time || ""}</span>
                </div>
                <div className={styles.checkArrow}>→</div>
                <div className={styles.checkTime}>
                  <span className={styles.checkLabel}>CHECK-OUT</span>
                  <span className={styles.checkDate}>{stay.check_out_date || "—"}</span>
                  <span className={styles.checkHour}>{stay.check_out_time || ""}</span>
                </div>
                <div className={styles.checkTime}>
                  <span className={styles.checkLabel}>NIGHTS</span>
                  <span className={styles.checkDate}>{stay.total_nights}</span>
                </div>
              </div>
              <div className={styles.stayRight}>
                {stay.confirmation_number && <span className="badge badge-primary">🎫 {stay.confirmation_number}</span>}
                <div className={styles.stayCost}>₹{(stay.cost_per_night * stay.total_nights).toLocaleString("en-IN")}</div>
                <div className="text-xs text-muted">₹{stay.cost_per_night.toLocaleString("en-IN")}/night</div>
                <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => startEdit(stay)} id={`edit-stay-${stay.id}`}>✏</button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteStay(stay.id)} id={`del-stay-${stay.id}`}>✕</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
