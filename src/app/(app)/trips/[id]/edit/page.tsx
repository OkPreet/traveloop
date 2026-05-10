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

// 🏨 Local Curated Hotels matching StayAndTravelSuggestions
const CURATED_HOTELS: Record<string, Array<{ name: string; tier: string; price: string; icon: string; perk: string }>> = {
  "New Delhi": [
    { name: "The Taj Mahal Hotel Delhi", tier: "Luxury 💎", price: "₹24,000/night", icon: "🏛️", perk: "Historic Lutyens Delhi location, pristine white glove butler service." },
    { name: "Radisson Blu Marina Connaught Place", tier: "Mid-Range 💛", price: "₹8,500/night", icon: "🏨", perk: "Centrally connected in CP, ideal for food tours & city shopping." },
    { name: "Smyle Inn Backpacker Stay", tier: "Budget 💚", price: "₹1,400/night", icon: "🛌", perk: "Right in Paharganj market, free breakfast and cozy dorm beds." }
  ],
  "Mumbai": [
    { name: "The Taj Mahal Palace & Tower", tier: "Luxury 💎", price: "₹35,000/night", icon: "🏰", perk: "Iconic ocean view Taj, heritage walks and high tea experience." },
    { name: "Hotel Suba International", tier: "Mid-Range 💛", price: "₹9,000/night", icon: "🏨", perk: "Sleek tech rooms near Mumbai Airport, complimentary airport shuttle." },
    { name: "Backpacker Panda Colaba", tier: "Budget 💚", price: "₹1,200/night", icon: "🛌", perk: "Walking distance to Marine Drive & Gateway of India." }
  ],
  "Jaipur": [
    { name: "Rambagh Palace (A Taj Hotel)", tier: "Luxury 💎", price: "₹42,000/night", icon: "👑", perk: "Live like a Maharaja, sprawling Mughal gardens, peacock watch." },
    { name: "ITC Rajputana Jaipur", tier: "Mid-Range 💛", price: "₹11,500/night", icon: "🏛️", perk: "Red brick Rajasthani architecture, gorgeous pool, and Dal Baati buffet." },
    { name: "Jaipur Blue Beds Hostel", tier: "Budget 💚", price: "₹900/night", icon: "🛌", perk: "Chic design-forward hostel with local art workshops and tea." }
  ],
  "Goa": [
    { name: "Taj Exotica Resort & Spa", tier: "Luxury 💎", price: "₹26,000/night", icon: "🌴", perk: "Breathtaking private beach stretch, golf course & luxury villas." },
    { name: "Caravela Beach Resort", tier: "Mid-Range 💛", price: "₹12,000/night", icon: "🏖️", perk: "Ocean-facing pool, daily beach sand volleyball, and live DJ shacks." },
    { name: "Baga Hostel & Guest House", tier: "Budget 💚", price: "₹1,500/night", icon: "🛌", perk: "Tucked inside quiet palm paths just 3 mins from Baga beach strip." }
  ],
  "Agra": [
    { name: "The Oberoi Amarvilas", tier: "Luxury 💎", price: "₹45,000/night", icon: "🕌", perk: "Every single room enjoys a completely uninterrupted view of the Taj Mahal." },
    { name: "Taj Hotel & Convention Centre", tier: "Mid-Range 💛", price: "₹8,500/night", icon: "🏢", perk: "Stunning rooftop infinity pool looking out to the Taj Mahal." },
    { name: "Agra Heritage Homestay", tier: "Budget 💚", price: "₹2,200/night", icon: "🏡", perk: "Cook traditional dinner with a local family, 10 mins to Taj gates." }
  ],
  "Varanasi": [
    { name: "BrijRama Palace - Heritage Hotel", tier: "Luxury 💎", price: "₹20,000/night", icon: "🏰", perk: "Historic fort palace right on Darbhanga Ghat, arrival via traditional row boat." },
    { name: "Alka Hotel & Ganga Guest House", tier: "Mid-Range 💛", price: "₹5,000/night", icon: "🏡", perk: "Rooftop terrace overlooking Meer Ghat, famous Ayurvedic massage center." },
    { name: "Zostel Varanasi Hostels", tier: "Budget 💚", price: "₹1,100/night", icon: "🛌", perk: "Walking distance to Dashashwamedh Ghat, active travelers social cafe." }
  ],
  "Amritsar": [
    { name: "Taj Swarna Amritsar", tier: "Luxury 💎", price: "₹14,000/night", icon: "🏛️", perk: "Stunning outdoor swimming pools, top-tier wellness spa, fine Punjabi cuisine." },
    { name: "Hyatt Regency Amritsar", tier: "Mid-Range 💛", price: "₹7,500/night", icon: "🏨", perk: "Complimentary scheduled luxury coach shuttle to the Golden Temple gates." },
    { name: "Golden Temple Sarai Complex", tier: "Budget 💚", price: "₹0 (Donation)", icon: "🛕", perk: "Community lodge rooms directly next to temple gates, highly spiritual." }
  ],
  "Srinagar": [
    { name: "The Lalit Grand Palace Srinagar", tier: "Luxury 💎", price: "₹24,000/night", icon: "🏰", perk: "Palatial chambers overlooking the Dal Lake, century-old Chinar trees." },
    { name: "Royal Houseboats Dal Lake", tier: "Mid-Range 💛", price: "₹9,500/night", icon: "🛶", perk: "Hand-carved cedar pine-wood floating houseboat with a private butler." },
    { name: "Lakeside View Cozy Homestay", tier: "Budget 💚", price: "₹2,000/night", icon: "🏡", perk: "Stay with local family, fresh home-cooked Kashmiri Wazwan dishes." }
  ],
  "Munnar": [
    { name: "Amber Dale Luxury Resort", tier: "Luxury 💎", price: "₹12,500/night", icon: "🏔️", perk: "Jacuzzi looking out onto misty tea plantation valleys and waterfalls." },
    { name: "Tea Valley Resort Munnar", tier: "Mid-Range 💛", price: "₹5,500/night", icon: "🏡", perk: "Stay in rustic cottages set directly inside working organic tea bushes." },
    { name: "Green Valley Cozy Lodge", tier: "Budget 💚", price: "₹1,600/night", icon: "🌳", perk: "Hiker friendly hostel offering guided spice hikes and campfire nights." }
  ],
  "Alleppey": [
    { name: "The Zuri Kumarakom Lake Resort", tier: "Luxury 💎", price: "₹25,000/night", icon: "🛶", perk: "Sprawling lake pool villas, Kerala heritage architecture, yoga centers." },
    { name: "Alleppey Houseboat Association", tier: "Mid-Range 💛", price: "₹12,000/night", icon: "🛶", perk: "Private luxury bedroom houseboat cruising along village channels." },
    { name: "Backwater Shore Homestay", tier: "Budget 💚", price: "₹1,800/night", icon: "🏡", perk: "Authentic canal homestay with fresh toddy and fish fry lunches." }
  ],
  "Pondicherry": [
    { name: "Palais de Mahé - CGH Earth", tier: "Luxury 💎", price: "₹18,500/night", icon: "🏛️", perk: "Stunning yellow high-ceiling French architecture in White Town center." },
    { name: "La Villa Pondicherry", tier: "Mid-Range 💛", price: "₹9,000/night", icon: "🏡", perk: "Boutique pool villa combining colonial plaster with modern chic design." },
    { name: "White Town Cozy Dorms", tier: "Budget 💚", price: "₹900/night", icon: "🛌", perk: "Budget friendly AC dorms, rooftop cafe, free cycle rentals." }
  ],
  "Hampi": [
    { name: "Evolve Back Kamalapura Palace", tier: "Luxury 💎", price: "₹34,000/night", icon: "👑", perk: "Stunning fort palace style with private deck pools, inspired by ruins." },
    { name: "Heritage Resort Hampi", tier: "Mid-Range 💛", price: "₹8,000/night", icon: "🏡", perk: "Beautiful villas surrounded by organic mango orchards, outdoor pool." },
    { name: "Hampi Boulders Homestay", tier: "Budget 💚", price: "₹1,800/night", icon: "⛰️", perk: "Cozy rooms tucked inside natural boulder formations near the river." }
  ],
  "Jaisalmer": [
    { name: "Suryagarh Jaisalmer Palace", tier: "Luxury 💎", price: "₹29,000/night", icon: "🏰", perk: "Majestic fortress resort offering camel rides & desert music nights." },
    { name: "Jaisalmer Marriott Resort", tier: "Mid-Range 💛", price: "₹11,000/night", icon: "🏢", perk: "Rooftop views of the golden Jaisalmer Fort, temperature-controlled pool." },
    { name: "Desert Safari Royal Camps", tier: "Budget 💚", price: "₹3,500/night", icon: "⛺", perk: "Desert swiss tents, Rajasthani buffet dinner, and dune camel safaris." }
  ]
};

export default function EditItineraryPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [stops, setStops] = useState<Stop[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [addedActivities, setAddedActivities] = useState<any[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [loading, setLoading] = useState(true);

  // Search/Filters
  const [actSearch, setActSearch] = useState("");
  const [actTypeFilter, setActTypeFilter] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Hotel inputs (for manual notepad additions)
  const [hotelForm, setHotelForm] = useState({ hotelName: "", costPerNight: "3000", totalNights: "1", cityId: "" });
  
  // Custom transport/hotel costs per stop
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
    setAddedActivities(tripData.activities || []);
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

    // Pre-populate city select if only one stop exists
    if (tripData.stops && tripData.stops.length === 1) {
      setHotelForm(p => ({ ...p, cityId: tripData.stops[0].city_id }));
    }

    setLoading(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Sights & Activities Handlers
  const addActivity = async (stopId: string, activityId: string) => {
    await fetch("/api/stop-activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stopId, activityId }),
    });
    setSuccessMsg("Activity added to your itinerary!");
    setTimeout(() => setSuccessMsg(""), 2000);
    fetchData();
  };

  const removeActivity = async (saId: string) => {
    await fetch("/api/stop-activities", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ saId }),
    });
    setSuccessMsg("Activity removed!");
    setTimeout(() => setSuccessMsg(""), 1500);
    fetchData();
  };

  // Hotel Lodging Handlers
  const addHotelStay = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { 
      tripId: id, 
      cityId: hotelForm.cityId, 
      hotelName: hotelForm.hotelName, 
      costPerNight: parseFloat(hotelForm.costPerNight) || 0, 
      totalNights: parseInt(hotelForm.totalNights) || 1 
    };
    await fetch("/api/hotel-stays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setHotelForm(p => ({ ...p, hotelName: "" }));
    setSuccessMsg("Hotel added to your notebook!");
    setTimeout(() => setSuccessMsg(""), 2000);
    
    // Refresh stays
    const staysRes = await fetch(`/api/hotel-stays?tripId=${id}`);
    setStays((await staysRes.json()).stays || []);
  };

  const addCuratedHotel = async (cityName: string, hotelName: string, priceString: string) => {
    const price = parseFloat(priceString.replace(/[^0-9]/g, "")) || 3000;
    const stop = stops.find(s => s.city_name.toLowerCase() === cityName.toLowerCase());
    const cityId = stop ? stop.city_id : "";

    const body = { 
      tripId: id, 
      cityId, 
      hotelName, 
      costPerNight: price, 
      totalNights: 2 // Default to 2 nights stay
    };
    
    await fetch("/api/hotel-stays", { 
      method: "POST", 
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify(body) 
    });
    
    setSuccessMsg(`Selected ${hotelName} (2 Nights)!`);
    setTimeout(() => setSuccessMsg(""), 2000);
    
    // Refresh stays
    const staysRes = await fetch(`/api/hotel-stays?tripId=${id}`);
    setStays((await staysRes.json()).stays || []);
  };

  const removeHotelStay = async (stayId: string) => {
    await fetch("/api/hotel-stays", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stayId }),
    });
    setSuccessMsg("Hotel removed!");
    setTimeout(() => setSuccessMsg(""), 1500);
    
    // Refresh stays
    const staysRes = await fetch(`/api/hotel-stays?tripId=${id}`);
    setStays((await staysRes.json()).stays || []);
  };

  // Stop Expenses Handler
  const updateStopCosts = async (stopId: string) => {
    const accommodation = parseFloat(accommodationCosts[stopId]) || 0;
    const transport = parseFloat(transportCosts[stopId]) || 0;
    await fetch("/api/stops", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stopId, accommodationCost: accommodation, transportCost: transport }),
    });
    setSuccessMsg("Costs updated successfully!");
    setTimeout(() => setSuccessMsg(""), 1500);
  };

  // Finalization Handler
  const finalizeTrip = async () => {
    setLoading(true);
    await fetch(`/api/trips/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFinalized: true }),
    });
    setLoading(false);
    router.push(`/trips/${id}/invoice`);
  };

  // Filter activities to ONLY show suggestions in the trip's finalized cities
  const tripCityNames = stops.map(s => s.city_name.toLowerCase());
  const suggestedActivities = activities.filter(a => 
    tripCityNames.includes(a.city_name.toLowerCase())
  );

  const filteredActs = suggestedActivities.filter((a) =>
    a.name.toLowerCase().includes(actSearch.toLowerCase()) &&
    (actTypeFilter === "" || a.type === actTypeFilter)
  );

  // Calculations
  const totalAccommodation = stays.reduce((s, h) => s + h.cost_per_night * h.total_nights, 0) + Object.values(accommodationCosts).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const totalTransport = Object.values(transportCosts).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const totalActivityCost = addedActivities.reduce((s, a) => s + (a.custom_cost ?? a.base_cost ?? 0), 0);
  const totalTripCost = totalAccommodation + totalTransport + totalActivityCost;

  if (loading) return <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading your itinerary details...</div>;

  return (
    <div className="fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">✏️ Itinerary Builder & Planner</h1>
          <p className="page-subtitle">{trip?.title} · India Trip Wizard</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Link href={`/trips/${id}`} className="btn btn-secondary">← Back to Trip</Link>
        </div>
      </div>

      {/* Premium 3-Step Wizard Progress Bar */}
      <div className={styles.wizardSteps}>
        {[
          { num: 1, label: "Sights & Activities", icon: "🎯" },
          { num: 2, label: "Hotels & Lodging", icon: "🏨" },
          { num: 3, label: "Cost Breakdown & Finalize", icon: "💰" }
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

      {/* STEP 1: Sights & Activities */}
      {step === 1 && (
        <div className={styles.builderLayout}>
          {/* Finalized Stops Reference Panel */}
          <div className={styles.timeline}>
            <div className={styles.stopsList}>
              <div className={styles.stopsHeader}>
                <h3>Your Finalized Route</h3>
              </div>
              {stops.length === 0 ? (
                <div style={{ padding: "1.5rem", color: "var(--text-muted)" }}>No destinations configured for this trip.</div>
              ) : (
                stops.map((stop, idx) => (
                  <div key={stop.id} className={styles.stopItem} style={{ background: "var(--bg-input)", marginBottom: "0.5rem" }}>
                    <div className={styles.stopNum}>D{stop.day_number}</div>
                    <div className={styles.stopInfo}>
                      <h4>{stop.city_name}</h4>
                      <p className="text-xs text-muted">Stop {idx + 1}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activities Suggestions Panel */}
          <div className={styles.searchPanels}>
            <div className={styles.panel}>
              <h3 className={styles.panelTitle}>✨ Suggested Local Activities & Places to Visit</h3>
              <p className="text-sm text-secondary" style={{ marginBottom: "1rem" }}>
                We have curated the best local attractions for your finalized destination(s). Toggle them to add them to your trip.
              </p>

              <div className={styles.actControls}>
                <div className="search-bar" style={{ flex: 1 }}>
                  <span>🔍</span>
                  <input id="builder-act-search" placeholder="Search attractions (e.g., Taj Mahal, Baga Beach)..." value={actSearch} onChange={(e) => setActSearch(e.target.value)} />
                </div>
                <select id="builder-act-type" className={styles.typeSelect} value={actTypeFilter} onChange={(e) => setActTypeFilter(e.target.value)}>
                  <option value="">All types</option>
                  {["adventure", "culture", "food", "relaxation", "shopping", "nature"].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              {stops.map(stop => {
                const stopActs = filteredActs.filter(a => a.city_name.toLowerCase() === stop.city_name.toLowerCase());
                return (
                  <div key={stop.id} style={{ marginBottom: "2rem" }}>
                    <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--primary-light)", display: "flex", alignItems: "center", gap: "0.5rem", borderBottom: "1px solid var(--border)", paddingBottom: "0.5rem" }}>
                      <span>📍</span> {stop.city_name} (Day {stop.day_number}) Sights & Activities
                    </h4>
                    {stopActs.length === 0 ? (
                      <p className="text-sm text-muted" style={{ padding: "1rem 0" }}>No specific recommendations found. Try adjusting filters or search query!</p>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem", marginTop: "1rem" }}>
                        {stopActs.map(act => {
                          const addedAct = addedActivities.find(aa => aa.activity_id === act.id && aa.stop_id === stop.id);
                          const isAdded = !!addedAct;
                          
                          return (
                            <div key={act.id} style={{ 
                              background: "var(--bg-card)", 
                              border: isAdded ? "1.5px solid var(--success)" : "1px solid var(--border)", 
                              borderRadius: "14px", 
                              padding: "1rem", 
                              display: "flex", 
                              flexDirection: "column", 
                              justifyContent: "space-between",
                              boxShadow: "var(--shadow-sm)",
                              transition: "all 0.25s ease"
                            }}>
                              <div>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                                  <span className="badge badge-secondary" style={{ fontSize: "0.7rem", textTransform: "capitalize" }}>
                                    {act.type}
                                  </span>
                                  {isAdded && <span className="badge badge-success" style={{ fontSize: "0.7rem" }}>✓ Added</span>}
                                </div>
                                <h5 style={{ fontWeight: 800, color: "white", fontSize: "0.95rem", marginBottom: "0.25rem" }}>{act.name}</h5>
                                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Duration: {act.duration_hours} hrs</p>
                              </div>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", paddingTop: "0.75rem", marginTop: "0.5rem" }}>
                                <span style={{ fontWeight: 700, color: "var(--success)", fontSize: "0.9rem" }}>₹{act.cost}</span>
                                {isAdded ? (
                                  <button className="btn btn-danger btn-sm" onClick={() => removeActivity(addedAct.id)}>
                                    Remove
                                  </button>
                                ) : (
                                  <button className="btn btn-primary btn-sm" onClick={() => addActivity(stop.id, act.id)}>
                                    + Add to Trip
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "1rem" }}>
              <button className="btn btn-primary btn-lg" onClick={() => setStep(2)}>Next Step: Select Hotels & Stays →</button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Hotels & Lodging */}
      {step === 2 && (
        <div style={{ maxWidth: 1024, margin: "0 auto" }}>
          <div style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontSize: "1.4rem", fontWeight: 900, color: "white" }}>🏨 Smart Lodging Selector</h2>
            <p className="text-sm text-secondary" style={{ marginTop: "0.25rem" }}>
              We have pre-matched your destination city with highly recommended curated hotels. Choose your favorite to log it into your trip stays.
            </p>
          </div>

          {/* Curated Recommendations per Finalized City Stop */}
          {stops.map(stop => {
            const cityName = stop.city_name;
            const hotels = CURATED_HOTELS[cityName] || [
              { name: `${cityName} Grand Palace`, tier: "Luxury 💎", price: "₹18,000/night", icon: "🏰", perk: "Five-star luxury with world class hospitality, stunning gardens, and pool." },
              { name: `${cityName} Heritage Inn`, tier: "Mid-Range 💛", price: "₹6,000/night", icon: "🏡", perk: "Comfortable heritage rooms, complimentary local breakfast, and sightseeing guidance." },
              { name: `${cityName} Backpacker Hub`, tier: "Budget 💚", price: "₹1,200/night", icon: "🛌", perk: "Centrally located premium shared beds, ideal for solo backpackers & explorers." }
            ];
            
            return (
              <div key={stop.id} style={{ marginBottom: "2.5rem", background: "rgba(255,255,255,0.01)", border: "1px solid var(--border)", padding: "1.5rem", borderRadius: "20px" }}>
                <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--primary-light)", display: "flex", alignItems: "center", gap: "0.5rem", borderBottom: "1px solid var(--border)", paddingBottom: "0.75rem", marginBottom: "1.25rem" }}>
                  <span>🏢</span> Recommended Stays in {cityName}
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem" }}>
                  {hotels.map((htl, idx) => {
                    const existingStay = stays.find(s => s.hotel_name.toLowerCase() === htl.name.toLowerCase() && s.city_name.toLowerCase() === cityName.toLowerCase());
                    const isSelected = !!existingStay;
                    
                    return (
                      <div key={idx} style={{ 
                        background: "var(--bg-card)", 
                        border: isSelected ? "2px solid var(--success)" : "1px solid var(--border)", 
                        borderRadius: "16px", 
                        padding: "1.25rem", 
                        display: "flex", 
                        flexDirection: "column", 
                        justifyContent: "space-between",
                        boxShadow: "var(--shadow-sm)",
                        transition: "all 0.25s ease"
                      }}>
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                            <span style={{ fontSize: "1.2rem" }}>{htl.icon}</span>
                            <span className="badge badge-secondary" style={{ fontSize: "0.7rem", fontWeight: 700 }}>
                              {htl.tier}
                            </span>
                          </div>
                          <h5 style={{ fontWeight: 800, color: "white", fontSize: "0.95rem", marginBottom: "0.35rem" }}>{htl.name}</h5>
                          <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: "1.4", marginBottom: "0.75rem" }}>{htl.perk}</p>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", paddingTop: "0.75rem", marginTop: "0.5rem" }}>
                          <span style={{ fontWeight: 800, color: "var(--success)", fontSize: "0.9rem" }}>{htl.price}</span>
                          {isSelected ? (
                            <button className="btn btn-danger btn-sm" onClick={() => removeHotelStay(existingStay.id)}>
                              Remove Stay
                            </button>
                          ) : (
                            <button className="btn btn-primary btn-sm" onClick={() => addCuratedHotel(cityName, htl.name, htl.price)}>
                              Select Stay (2 nights)
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Fallback Manual Notepad for Custom Additions */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginTop: "2rem" }}>
            <div className="card">
              <h3 style={{ marginBottom: "1rem", fontSize: "1.1rem" }}>📝 Add Custom/Other Hotel Stay</h3>
              <form onSubmit={addHotelStay} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div className="form-group">
                  <label className="form-label">Hotel Name *</label>
                  <input id="hotel-name-input" type="text" className="form-input" placeholder="Taj, Zostel, AirBnB..." value={hotelForm.hotelName} onChange={e => setHotelForm(p => ({ ...p, hotelName: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination City</label>
                  <select className="form-input" style={{ appearance: "auto" }} value={hotelForm.cityId} onChange={e => setHotelForm(p => ({ ...p, cityId: e.target.value }))} required>
                    <option value="">Select city...</option>
                    {stops.map(s => <option key={s.id} value={s.city_id}>{s.city_name}</option>)}
                  </select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="form-group">
                    <label className="form-label">Cost per Night (₹)</label>
                    <input type="number" className="form-input" value={hotelForm.costPerNight} onChange={e => setHotelForm(p => ({ ...p, costPerNight: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Total Nights</label>
                    <input type="number" className="form-input" value={hotelForm.totalNights} onChange={e => setHotelForm(p => ({ ...p, totalNights: e.target.value }))} />
                  </div>
                </div>
                <button id="add-hotel-submit" type="submit" className="btn btn-primary" style={{ marginTop: "0.5rem" }} disabled={!hotelForm.hotelName || !hotelForm.cityId}>
                  + Add Custom Stay
                </button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: "1rem", fontSize: "1.1rem" }}>📋 Selected Lodgings Summary</h3>
              {stays.length === 0 ? (
                <p className="text-sm text-muted">No hotel stays added yet. Select a recommended hotel above or input custom stay details.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {stays.map((h, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", background: "var(--bg-input)", padding: "0.75rem 1rem", borderRadius: "12px", border: "1px solid var(--border)" }}>
                      <div>
                        <strong style={{ fontSize: "0.9rem", color: "white" }}>{h.hotel_name}</strong>
                        <div className="text-xs text-muted" style={{ marginTop: "0.2rem" }}>{h.city_name} · {h.total_nights} nights</div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.25rem" }}>
                        <span style={{ color: "var(--success)", fontWeight: 800, fontSize: "0.9rem" }}>
                          ₹{(h.cost_per_night * h.total_nights).toLocaleString("en-IN")}
                        </span>
                        <button style={{ background: "none", border: "none", color: "var(--danger)", fontSize: "0.75rem", cursor: "pointer", fontWeight: 600 }} onClick={() => removeHotelStay(h.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2rem" }}>
            <button className="btn btn-secondary" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-primary btn-lg" onClick={() => setStep(3)}>Next Step: Finalize & Cost Summary →</button>
          </div>
        </div>
      )}

      {/* STEP 3: Cost Breakdown & Finalize */}
      {step === 3 && (
        <div style={{ maxWidth: 840, margin: "0 auto" }}>
          {/* Transport & Additional costs */}
          <div className="card mb-2" style={{ border: "1px solid var(--border)" }}>
            <h3 style={{ marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>🚌</span> Transport & Accommodation Cost Pad
            </h3>
            <p className="text-sm text-muted mb-3">Adjust your transport and custom additional lodging costs for each route stop below.</p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {stops.map((stop) => (
                <div key={stop.id} style={{ background: "var(--bg-input)", padding: "1rem", borderRadius: "12px", border: "1px solid var(--border)" }}>
                  <div style={{ fontWeight: 700, marginBottom: "0.75rem", color: "white" }}>{stop.city_name} (Stop Day {stop.day_number}) Stops Expenses</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 100px", gap: "1rem", alignItems: "end" }}>
                    <div className="form-group">
                      <label className="form-label">Transport to Stop (₹)</label>
                      <input type="number" className="form-input" value={transportCosts[stop.id] || "0"} onChange={e => setTransportCosts(p => ({ ...p, [stop.id]: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Additional Accommodation (₹)</label>
                      <input type="number" className="form-input" value={accommodationCosts[stop.id] || "0"} onChange={e => setAccommodationCosts(p => ({ ...p, [stop.id]: e.target.value }))} />
                    </div>
                    <button className="btn btn-primary btn-sm" style={{ height: "40px", fontWeight: 700 }} onClick={() => updateStopCosts(stop.id)}>Save</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Complete Itinerary Summary and cost breakdown card */}
          <div className="card" style={{ border: "2px solid var(--success)", padding: "2rem" }}>
            <h3 style={{ color: "var(--success)", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>📊</span> Trip Finalization Summary
            </h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "2rem" }}>
              {/* Accommodation line */}
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border)", paddingBottom: "0.75rem" }}>
                <div>
                  <span style={{ fontWeight: 700, color: "white" }}>🏨 Total Hotel Stays & Lodging</span>
                  <div className="text-xs text-muted" style={{ marginTop: "0.2rem" }}>
                    Includes {stays.length} booked stays and manually set stop lodging costs.
                  </div>
                </div>
                <strong style={{ fontSize: "1rem", color: "white" }}>₹{totalAccommodation.toLocaleString("en-IN")}</strong>
              </div>

              {/* Transport line */}
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border)", paddingBottom: "0.75rem" }}>
                <div>
                  <span style={{ fontWeight: 700, color: "white" }}>🚌 Total Transport & Conveyance</span>
                  <div className="text-xs text-muted" style={{ marginTop: "0.2rem" }}>
                    Includes flights, train, road trips, and local cabs log.
                  </div>
                </div>
                <strong style={{ fontSize: "1rem", color: "white" }}>₹{totalTransport.toLocaleString("en-IN")}</strong>
              </div>

              {/* Sights & Activities line */}
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border)", paddingBottom: "0.75rem" }}>
                <div>
                  <span style={{ fontWeight: 700, color: "white" }}>🎯 Sights, Monuments & Activities</span>
                  <div className="text-xs text-muted" style={{ marginTop: "0.2rem" }}>
                    Includes {addedActivities.length} selected local experiences and sight entries.
                  </div>
                </div>
                <strong style={{ fontSize: "1rem", color: "white" }}>₹{totalActivityCost.toLocaleString("en-IN")}</strong>
              </div>

              {/* Grand Total line */}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.35rem", paddingTop: "0.5rem" }}>
                <span style={{ fontWeight: 800, color: "white" }}>GRAND ESTIMATED TOTAL</span>
                <span style={{ color: "var(--success)", fontWeight: 800 }}>₹{totalTripCost.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <button className="btn btn-primary btn-lg w-full" style={{ padding: "1.1rem", background: "var(--gradient-success)", boxShadow: "var(--shadow-primary)", fontSize: "1.05rem", fontWeight: 800 }} onClick={finalizeTrip} id="finalize-trip-btn">
              🔒 Finalize Trip & Generate Invoice →
            </button>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-start", marginTop: "1.5rem" }}>
            <button className="btn btn-secondary" onClick={() => setStep(2)}>← Back</button>
          </div>
        </div>
      )}
    </div>
  );
}
