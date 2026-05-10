'use client';

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./edit.module.css";

interface City { id: string; name: string; state: string; description: string; image_url: string; }
interface Activity { id: string; name: string; type: string; cost: number; duration_hours: number; city_name: string; }
interface Stop { id: string; city_id: string; city_name: string; country: string; city_image: string; day_number: number; order_index: number; notes: string; accommodation_cost: number; transport_cost: number; }
interface Stay { id: string; hotel_name: string; city_name: string; cost_per_night: number; total_nights: number; }
interface Trip { id: string; title: string; status: string; start_date: string; end_date: string; is_finalized: boolean; }

export default function EditItineraryPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [stops, setStops] = useState<Stop[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [loading, setLoading] = useState(true);

  // Search/Filters
  const [citySearch, setCitySearch] = useState("");
  const [actSearch, setActSearch] = useState("");
  const [actTypeFilter, setActTypeFilter] = useState("");
  const [selectedDay, setSelectedDay] = useState(1);
  const [addingStop, setAddingStop] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  // Hotel inputs
  const [hotelForm, setHotelForm] = useState({ hotelName: "", costPerNight: "3000", totalNights: "1", cityId: "" });
  
  // Custom transport inputs per stop
  const [transportCosts, setTransportCosts] = useState<Record<string, string>>({});
  const [accommodationCosts, setAccommodationCosts] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    const [tripRes, citiesRes, actsRes, staysRes] = await Promise.all([
      fetch(`/api/trips/${id}`),
      fetch(`/api/cities?limit=100`),
      fetch(`/api/activities?limit=100`),
      fetch(`/api/hotel-stays?tripId=${id}`)
    ]);
    const tripData = await tripRes.json();
    const citiesData = await citiesRes.json();
    const actsData = await actsRes.json();
    const staysData = await staysRes.json();

    setTrip(tripData.trip);
    setStops(tripData.stops || []);
    setCities(citiesData.cities || []);
    setActivities(actsData.activities || []);
    setStays(staysData.stays || []);

    // Initial transport/hotel costs from db
    const tc: Record<string, string> = {};
    const ac: Record<string, string> = {};
    (tripData.stops || []).forEach((s: Stop) => {
      tc[s.id] = String(s.transport_cost || 0);
      ac[s.id] = String(s.accommodation_cost || 0);
    });
    setTransportCosts(tc);
    setAccommodationCosts(ac);

    setLoading(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const maxDay = Math.max(...stops.map((s) => s.day_number), 1);

  const addStop = async (cityId: string) => {
    setAddingStop(true);
    const res = await fetch("/api/stops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId: id, cityId, dayNumber: selectedDay, orderIndex: stops.filter((s) => s.day_number === selectedDay).length }),
    });
    const data = await res.json();
    if (data.stop) {
      setStops((prev) => [...prev, data.stop]);
      setSuccessMsg(`Added stop in Day ${selectedDay}`);
      setTimeout(() => setSuccessMsg(""), 2000);
      fetchData();
    }
    setAddingStop(false);
  };

  const removeStop = async (stopId: string) => {
    await fetch("/api/stops", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stopId }),
    });
    setStops((prev) => prev.filter((s) => s.id !== stopId));
  };

  const addActivity = async (stopId: string, activityId: string) => {
    await fetch("/api/stop-activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stopId, activityId }),
    });
    setSuccessMsg("Activity added!");
    setTimeout(() => setSuccessMsg(""), 2000);
    fetchData();
  };

  const addHotelStay = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { tripId: id, cityId: hotelForm.cityId, hotelName: hotelForm.hotelName, costPerNight: parseFloat(hotelForm.costPerNight) || 0, totalNights: parseInt(hotelForm.totalNights) || 1 };
    await fetch("/api/hotel-stays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setHotelForm({ hotelName: "", costPerNight: "3000", totalNights: "1", cityId: "" });
    const staysRes = await fetch(`/api/hotel-stays?tripId=${id}`);
    setStays((await staysRes.json()).stays || []);
  };

  const updateStopCosts = async (stopId: string) => {
    const accommodation = parseFloat(accommodationCosts[stopId]) || 0;
    const transport = parseFloat(transportCosts[stopId]) || 0;
    await fetch("/api/stops", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stopId, accommodationCost: accommodation, transportCost: transport }),
    });
    setSuccessMsg("Costs updated!");
    setTimeout(() => setSuccessMsg(""), 1500);
  };

  const finalizeTrip = async () => {
    await fetch(`/api/trips/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFinalized: true }),
    });
    router.push(`/trips/${id}/invoice`);
  };

  const filteredCities = cities.filter((c) =>
    c.name.toLowerCase().includes(citySearch.toLowerCase()) || c.state.toLowerCase().includes(citySearch.toLowerCase())
  );

  const filteredActs = activities.filter((a) =>
    a.name.toLowerCase().includes(actSearch.toLowerCase()) &&
    (actTypeFilter === "" || a.type === actTypeFilter)
  );

  const totalAccommodation = stays.reduce((s, h) => s + h.cost_per_night * h.total_nights, 0) + Object.values(accommodationCosts).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const totalTransport = Object.values(transportCosts).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const totalTripCost = totalAccommodation + totalTransport;

  if (loading) return <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading...</div>;

  return (
    <div className="fade-in">
      {/* Title */}
      <div className="page-header">
        <div>
          <h1 className="page-title">✏️ Itinerary Builder & Planner</h1>
          <p className="page-subtitle">{trip?.title} · India Trip Wizard</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Link href={`/trips/${id}`} className="btn btn-secondary">← Back to Trip</Link>
        </div>
      </div>

      {/* Step Progress Bar */}
      <div className={styles.wizardSteps}>
        {[
          { num: 1, label: "Destinations & Stops", icon: "🗺️" },
          { num: 2, label: "Activities & Sights", icon: "🎯" },
          { num: 3, label: "Hotels & Lodging", icon: "🏨" },
          { num: 4, label: "Cost Breakdown & Finalize", icon: "💰" }
        ].map((s) => (
          <div key={s.num} className={`${styles.wizardStep} ${step === s.num ? styles.wizardStepActive : ""}`} onClick={() => setStep(s.num)}>
            <div className={styles.wizardStepIcon}>{s.icon}</div>
            <div>
              <div className={styles.wizardStepNum}>STEP {s.num}</div>
              <div className={styles.wizardStepLabel}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {successMsg && <div className={styles.successBanner}>{successMsg}</div>}

      {/* Step Content */}
      {step === 1 && (
        <div className={styles.builderLayout}>
          {/* Day & Stops Timeline */}
          <div className={styles.timeline}>
            <div className={styles.daySelector}>
              <span className="text-sm text-secondary" style={{ fontWeight: 600 }}>Select Day:</span>
              <div className={styles.dayTabs}>
                {Array.from({ length: maxDay + 1 }, (_, i) => i + 1).map((d) => (
                  <button key={d} className={`${styles.dayTab} ${selectedDay === d ? styles.dayTabActive : ""}`} onClick={() => setSelectedDay(d)} id={`day-tab-${d}`}>
                    Day {d}
                  </button>
                ))}
                <button className={`${styles.dayTab} ${styles.dayTabAdd}`} onClick={() => setSelectedDay(maxDay + 1)} id="add-day-btn">
                  + Day
                </button>
              </div>
            </div>

            <div className={styles.stopsList}>
              <div className={styles.stopsHeader}>
                <h3>Day {selectedDay} Stops</h3>
                <span className="badge badge-muted">{stops.filter((s) => s.day_number === selectedDay).length} stops</span>
              </div>
              {stops.filter((s) => s.day_number === selectedDay).length === 0 ? (
                <div className="empty-state" style={{ padding: "2rem" }}>
                  <p className="empty-state-title">No stops for Day {selectedDay}</p>
                  <p className="empty-state-text">Select a destination from the panel on the right</p>
                </div>
              ) : (
                stops.filter((s) => s.day_number === selectedDay).map((stop, idx) => (
                  <div key={stop.id} className={styles.stopItem} id={`stop-${stop.id}`}>
                    <div className={styles.stopNum}>{idx + 1}</div>
                    <div className={styles.stopInfo}>
                      <h4>{stop.city_name || "Unknown City"}</h4>
                      <p className="text-xs text-muted">India</p>
                    </div>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => removeStop(stop.id)} id={`remove-stop-${stop.id}`}>✕</button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Add Cities panel */}
          <div className={styles.searchPanels}>
            <div className={styles.panel}>
              <h3 className={styles.panelTitle}>🇮🇳 Select Destination Cities for Day {selectedDay}</h3>
              <div className="search-bar" style={{ marginBottom: "1rem" }}>
                <span>🔍</span>
                <input id="builder-city-search" placeholder="Search Delhi, Mumbai, Goa..." value={citySearch} onChange={(e) => setCitySearch(e.target.value)} />
              </div>
              <div className={styles.cityList}>
                {filteredCities.map((city) => (
                  <div key={city.id} className={styles.cityRow} id={`city-row-${city.id}`}>
                    <div className={styles.cityRowInfo}>
                      <span className={styles.cityRowName}>{city.name}</span>
                      <span className="text-xs text-muted">{city.state}, India</span>
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => addStop(city.id)} disabled={addingStop} id={`add-city-${city.id}`}>
                      + Add to Day {selectedDay}
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <button className="btn btn-primary btn-lg" style={{ alignSelf: "flex-end" }} onClick={() => setStep(2)}>Next Step: Add Activities →</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className={styles.builderLayout}>
          <div className={styles.timeline}>
            <div className={styles.stopsList}>
              <div className={styles.stopsHeader}>
                <h3>Your Itinerary Stops</h3>
              </div>
              {stops.length === 0 ? (
                <div style={{ padding: "1.5rem", color: "var(--text-muted)" }}>Please add stops in Step 1 first.</div>
              ) : (
                stops.map((stop) => (
                  <div key={stop.id} className={styles.stopItem} style={{ background: "var(--bg-input)", marginBottom: "0.5rem" }}>
                    <div className={styles.stopNum}>D{stop.day_number}</div>
                    <div className={styles.stopInfo}>
                      <h4>{stop.city_name}</h4>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={styles.searchPanels}>
            <div className={styles.panel}>
              <h3 className={styles.panelTitle}>🎯 Add Sights, Monuments & Activities</h3>
              <div className={styles.actControls}>
                <div className="search-bar" style={{ flex: 1 }}>
                  <span>🔍</span>
                  <input id="builder-act-search" placeholder="Search Taj Mahal, Old Delhi..." value={actSearch} onChange={(e) => setActSearch(e.target.value)} />
                </div>
                <select id="builder-act-type" className={styles.typeSelect} value={actTypeFilter} onChange={(e) => setActTypeFilter(e.target.value)}>
                  <option value="">All types</option>
                  {["adventure", "culture", "food", "relaxation", "shopping", "nature"].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className={styles.actList}>
                {filteredActs.map((act) => {
                  const matchedStop = stops.find(s => s.city_name === act.city_name);
                  return (
                    <div key={act.id} className={styles.actRow} id={`act-row-${act.id}`}>
                      <div className={styles.actInfo}>
                        <span className={styles.actName}>{act.name}</span>
                        <span className="text-xs text-muted">{act.city_name} · ₹{act.cost} · {act.duration_hours}h</span>
                      </div>
                      {matchedStop ? (
                        <button className="btn btn-primary btn-sm" onClick={() => addActivity(matchedStop.id, act.id)} id={`add-act-${act.id}`}>
                          + Add to {matchedStop.city_name} (Day {matchedStop.day_number})
                        </button>
                      ) : (
                        <span className="text-xs text-muted">Add city to itinerary first</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem" }}>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary btn-lg" onClick={() => setStep(3)}>Next Step: Add Hotels →</button>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
          <div className="card mb-2">
            <h3 style={{ marginBottom: "1rem" }}>🏨 Quick Hotel Notepad (Add Stay)</h3>
            <form onSubmit={addHotelStay} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label className="form-label">Hotel Name *</label>
                <input id="hotel-name-input" type="text" className="form-input" placeholder="Taj Hotel / Zostel..." value={hotelForm.hotelName} onChange={e => setHotelForm(p => ({ ...p, hotelName: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Destination City</label>
                <select className="form-select" value={hotelForm.cityId} onChange={e => setHotelForm(p => ({ ...p, cityId: e.target.value }))}>
                  <option value="">Select city...</option>
                  {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Cost per Night (₹)</label>
                <input type="number" className="form-input" value={hotelForm.costPerNight} onChange={e => setHotelForm(p => ({ ...p, costPerNight: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Nights</label>
                <input type="number" className="form-input" value={hotelForm.totalNights} onChange={e => setHotelForm(p => ({ ...p, totalNights: e.target.value }))} />
              </div>
              <button id="add-hotel-submit" type="submit" className="btn btn-primary" style={{ gridColumn: "1/-1", marginTop: "0.5rem" }}>Add Hotel Stay</button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: "1rem" }}>Your Hotel Notepad Summary</h3>
            {stays.length === 0 ? (
              <p className="text-sm text-muted">No hotel stays added yet</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {stays.map((h, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", background: "var(--bg-input)", padding: "0.75rem", borderRadius: "var(--radius-md)" }}>
                    <div>
                      <strong>{h.hotel_name}</strong>
                      <div className="text-xs text-muted">{h.city_name} · {h.total_nights} nights</div>
                    </div>
                    <div style={{ color: "var(--success)", fontWeight: 700 }}>₹{(h.cost_per_night * h.total_nights).toLocaleString("en-IN")}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem" }}>
            <button className="btn btn-secondary" onClick={() => setStep(2)}>← Back</button>
            <button className="btn btn-primary btn-lg" onClick={() => setStep(4)}>Next Step: Cost Breakdown & Finalize →</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div style={{ maxWidth: 840, margin: "0 auto" }}>
          <div className="card mb-2" style={{ border: "1px solid var(--border)" }}>
            <h3 style={{ marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>💰</span> Indian Trip Cost & Necessity Notepad
            </h3>
            <p className="text-sm text-muted mb-3">Input your estimated transport and other accommodation costs per stop to calculate the finalize list</p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {stops.map((stop) => (
                <div key={stop.id} style={{ background: "var(--bg-input)", padding: "1rem", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)" }}>
                  <div style={{ fontWeight: 700, marginBottom: "0.75rem" }}>{stop.city_name} (Day {stop.day_number}) Stop Costs</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 100px", gap: "1rem", alignItems: "end" }}>
                    <div className="form-group">
                      <label className="form-label">Transport to Stop (₹)</label>
                      <input type="number" className="form-input" value={transportCosts[stop.id] || "0"} onChange={e => setTransportCosts(p => ({ ...p, [stop.id]: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Additional Accommodation (₹)</label>
                      <input type="number" className="form-input" value={accommodationCosts[stop.id] || "0"} onChange={e => setAccommodationCosts(p => ({ ...p, [stop.id]: e.target.value }))} />
                    </div>
                    <button className="btn btn-primary btn-sm" style={{ height: "40px" }} onClick={() => updateStopCosts(stop.id)}>Save</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ border: "2px solid var(--success)" }}>
            <h3 style={{ color: "var(--success)", marginBottom: "1rem" }}>📊 Trip Finalization Summary</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>🏨 Total Accommodation Cost</span><strong>₹{totalAccommodation.toLocaleString("en-IN")}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>✈️ Total Transport Cost</span><strong>₹{totalTransport.toLocaleString("en-IN")}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.25rem", borderTop: "1px solid var(--border)", paddingTop: "0.75rem", marginTop: "0.25rem" }}>
                <span>GRAND ESTIMATED TOTAL</span>
                <span style={{ color: "var(--success)", fontWeight: 800 }}>₹{totalTripCost.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <button className="btn btn-primary btn-lg w-full" style={{ padding: "1rem", background: "var(--gradient-success)", boxShadow: "var(--shadow-primary)" }} onClick={finalizeTrip} id="finalize-trip-btn">
              🔒 Finalize Trip & Generate Invoice →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
