'use client';

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import styles from "./invoice.module.css";

interface InvoiceData {
  trip: { title: string; description: string; start_date: string; end_date: string; user_name: string; user_email: string; };
  stops: Array<{ city_name: string; state: string; }>;
  activities: Array<{ activity_name: string; custom_name: string; type: string; custom_cost: number; base_cost: number; stop_id: string; }>;
  costs: Array<{ category: string; amount: number; notes: string; }>;
  hotels: Array<{ hotel_name: string; city_name: string; total_nights: number; cost_per_night: number; room_type: string; check_in_date: string; check_out_date: string; confirmation_number: string; }>;
  summary: { actTotal: number; hotelTotal: number; transportTotal: number; extraTotal: number; grandTotal: number; };
}

const CAT_ICONS: Record<string, string> = { transport: "✈️", stay: "🏨", activities: "🎯", meals: "🍽️", other: "📦" };

// ✈ Hardcoded transit routing for curated city pairs
const TRANSIT_ROUTING_DB: Record<string, Record<string, Array<{ mode: string; time: string; cost: string; details: string; icon: string }>>> = {
  "New Delhi": {
    "Jaipur": [
      { mode: "🚆 Vande Bharat Express", time: "4.5 Hours", cost: "₹950 Chair Car", details: "Train 20978 from New Delhi (NDLS) to Jaipur Junction (JP). Very fast and includes breakfast.", icon: "🚆" },
      { mode: "✈️ Direct Flight", time: "1 Hour", cost: "₹3,100", details: "Indigo or Air India flights from IGI Airport (DEL) to Sanganer Airport (JAI).", icon: "✈️" },
      { mode: "🚌 Luxury Volvo Sleeper Bus", time: "5.5 Hours", cost: "₹650", details: "Frequent bus departures from Kashmere Gate ISBT or IFFCO Chowk, Gurgaon.", icon: "🚌" },
      { mode: "🚗 Self-Drive / Cab", time: "4.5 Hours", cost: "₹1,400 Fuel & Toll", details: "Drive via the newly launched Delhi-Mumbai Expressway NE4. Superb highway conditions.", icon: "🚗" }
    ],
    "Goa": [
      { mode: "✈️ Direct Flight", time: "2.5 Hours", cost: "₹5,200", details: "Daily flights from DEL into MOPA Manohar International Airport or Dabolim.", icon: "✈️" },
      { mode: "🚆 Rajdhani Express Train", time: "24 Hours", cost: "₹2,600 AC 3-Tier", details: "Train 12432 from Hazrat Nizamuddin to Madgaon. Highly comfortable overnight option.", icon: "🚆" },
      { mode: "🚌 Bus & Train Connect", time: "28 Hours", cost: "₹1,900", details: "Take train/bus from Delhi to Mumbai, then catch an overnight sleeper bus to Goa.", icon: "🚌" }
    ],
    "Agra": [
      { mode: "🚆 Gatimaan Express Train", time: "1 Hour 40 Mins", cost: "₹750 Chair Car", details: "India's fastest passenger train from Nizamuddin to Agra Cantt. Exceptional punctuality.", icon: "🚆" },
      { mode: "🚗 Road (Yamuna Expressway)", time: "3 Hours", cost: "₹800 Fuel/Tolls", details: "Drive via Yamuna Expressway. Concrete six-lane road with great highway amenities.", icon: "🚗" },
      { mode: "🚌 Interstate AC Bus", time: "4 Hours", cost: "₹450", details: "Regular departures from Sarai Kale Khan or Anand Vihar bus terminus.", icon: "🚌" }
    ],
    "Srinagar": [
      { mode: "✈️ Direct Flight", time: "1 Hour 25 Mins", cost: "₹4,900", details: "Daily direct flight into Srinagar Sheikh-ul-Alam Airport. Spectacular mountain views.", icon: "✈️" },
      { mode: "🚆 Train & Mountain Cab", time: "14 Hours", cost: "₹1,400", details: "Vande Bharat Express to Jammu Tawi, then transfer to an active shared mountain cruiser to Srinagar.", icon: "🚆" }
    ],
    "Amritsar": [
      { mode: "🚆 Vande Bharat Train", time: "5.5 Hours", cost: "₹1,100", details: "Superb daily morning executive express from New Delhi Station straight to Amritsar gates.", icon: "🚆" },
      { mode: "🚌 AC Sleeper Coach", time: "8.5 Hours", cost: "₹850", details: "Overnight luxury bus routes departing from Majnu Ka Tilla, Delhi.", icon: "🚌" }
    ]
  },
  "Mumbai": {
    "Goa": [
      { mode: "✈️ Direct Flight", time: "1 Hour 10 Mins", cost: "₹2,900", details: "Hourly departures from CSMT Terminal 1 or 2 into Dabolim/MOPA Airport.", icon: "✈️" },
      { mode: "🚆 Tejas Express Train", time: "8.5 Hours", cost: "₹1,350 AC Chair", details: "Train 22119 featuring automatic doors, snack boxes, and scenic Konkan railway tunnels.", icon: "🚆" },
      { mode: "🚌 AC Sleeper Volvo Bus", time: "11 Hours", cost: "₹950", details: "Overnight luxury sleeper coaches departing Borivali, Andheri, or Vashi daily.", icon: "🚌" },
      { mode: "🚗 Self-Drive (NH48)", time: "10 Hours", cost: "₹4,200 Fuel/Tolls", details: "Drive via Pune-Kolhapur expressway route. Excellent restaurants and valley curves.", icon: "🚗" }
    ],
    "Jaipur": [
      { mode: "✈️ Direct Flight", time: "1 Hour 40 Mins", cost: "₹4,200", details: "Direct Indigo or Air India flight from Mumbai to Jaipur.", icon: "✈️" },
      { mode: "🚆 Duronto Express Train", time: "16 Hours", cost: "₹2,100 AC 3-Tier", details: "Superfast non-stop rail connection departing Mumbai Central to Jaipur Junction.", icon: "🚆" },
      { mode: "🚌 Interstate Sleeper Bus", time: "22 Hours", cost: "₹1,300", details: "Not highly recommended. Long drive with dinner stops at Vadodara & Udaipur.", icon: "🚌" }
    ],
    "Pune": [
      { mode: "🚗 Expressway Cab / Drive", time: "3 Hours", cost: "₹700 Fuel/Tolls", details: "Smooth drive via iconic Mumbai-Pune Expressway. Very popular weekend gateway.", icon: "🚗" },
      { mode: "🚆 Deccan Queen Train", time: "3.5 Hours", cost: "₹450 Chair Car", details: "Historical daily commuter express. Do try their iconic bread cutlet in pantry car.", icon: "🚆" },
      { mode: "🚌 Shivneri AC Bus", time: "4 Hours", cost: "₹400", details: "Frequent air-conditioned public luxury bus departing Dadar / Borivali.", icon: "🚌" }
    ]
  },
  "Bengaluru": {
    "Munnar": [
      { mode: "🚌 Overnight Multi-Axle Bus", time: "10 Hours", cost: "₹1,200 Sleeper", details: "Premium luxury sleeper buses departing Majestic/Kalpalli overnight.", icon: "🚌" },
      { mode: "🚗 Road Trip (NH44)", time: "8.5 Hours", cost: "₹4,500 Fuel", details: "Scenic road route via Salem, Udumalpet ghat pass road. High altitude wildlife curves.", icon: "🚗" },
      { mode: "✈️ Flight & Cab Combo", time: "5 Hours", cost: "₹4,800", details: "Fly to Kochi (1h), then charter a scenic mountain taxi to Munnar Valley (4h).", icon: "✈️" }
    ],
    "Goa": [
      { mode: "✈️ Direct Flight", time: "1 Hour 10 Mins", cost: "₹3,400", details: "Direct flights departing Bengaluru Kempegowda Airport (BLR) to MOPA/Dabolim.", icon: "✈️" },
      { mode: "🚆 KSR Goa Express", time: "14 Hours", cost: "₹1,150 AC 3-Tier", details: "Beautiful overnight train crossing Castle Rock and the Dudhsagar Waterfalls.", icon: "🚆" },
      { mode: "🚌 KSRTC Ambaari Sleeper", time: "12.5 Hours", cost: "₹1,100", details: "Government operated premium multi-axle sleeper bus. Highly reliable.", icon: "🚌" }
    ],
    "Hampi": [
      { mode: "🚆 Hampi Express Train", time: "7.5 Hours", cost: "₹650 AC 3-Tier", details: "Overnight train from KSR Bengaluru to Hosapete Junction (nearest station to Hampi).", icon: "🚆" },
      { mode: "🚗 Road Trip (NH50)", time: "6 Hours", cost: "₹2,500 Fuel", details: "Drive along superb 4-lane national highway past gorgeous Chitradurga wind farms.", icon: "🚗" },
      { mode: "🚌 AC Sleeper Bus", time: "7.5 Hours", cost: "₹700", details: "Regular departures from Majestic/Anand Rao Circle.", icon: "🚌" }
    ]
  }
};

// Helper to calculate packing lists dynamically
function getPackingSuggestions(cities: string[], activities: any[]) {
  const items = new Set<string>();

  // General Essentials (always added)
  items.add("📱 Phone Chargers, Multi-plug adapter & high-speed Power Bank (20,000mAh)");
  items.add("🪪 Government ID proofs (Aadhaar / Passport / Voter ID) & copies of booking slips");
  items.add("💊 Medical Kit (Paracetamol, Pain relief spray, Avomine for motion sickness, Band-aids)");
  items.add("🧴 Toothbrush, Travel paste, Face wash, and hygiene essentials");
  items.add("🧴 Hand sanitizer, Wet wipes, and dry tissue packs");
  items.add("🪙 Physical Cash (Highly useful for rural entry tickets, auto-rickshaws & street food stalls)");

  const lowerCities = cities.map(c => c.toLowerCase());

  // Cold Hills / Trekking
  const hillCities = ["srinagar", "manali", "munnar", "shimla", "leh", "darjeeling", "gangtok", "ooty"];
  const hasHills = lowerCities.some(c => hillCities.some(hc => c.includes(hc)));
  if (hasHills) {
    items.add("🧥 Thick fleece jacket, windproof down jacket, or wool coat");
    items.add("🧣 Thermal innerwear tops and bottoms (crucial for high altitudes)");
    items.add("🧤 Woolen gloves, earmuffs, scarf, and warm beanies");
    items.add("🥾 Rugged hiking shoes or heavy walking boots with thick wool socks");
    items.add("🧴 Cold cream, high-intensity moisturizer, and cocoa lip balm");
  }

  // Coastal / Beaches
  const beachCities = ["goa", "pondicherry", "kochi", "alleppey", "chennai"];
  const hasBeaches = lowerCities.some(c => beachCities.some(bc => c.includes(bc)));
  if (hasBeaches) {
    items.add("🩳 Beach shorts, swim trunks, light dresses, and airy linen/cotton garments");
    items.add("🕶️ Sunglasses with UV protection, sun-shading hat, and light beach towel");
    items.add("🧴 Waterproof broad-spectrum sunscreen (SPF 50+) and soothing aloe vera gel");
    items.add("🩴 Water-resistant sandals, flip-flops, or casual beach sliders");
    items.add("🎒 Water-resistant dry pouch to safe-keep smartphones & cash around sea waves");
  }

  // Cultural / Heritage Monuments / Temples
  const heritageCities = ["amritsar", "varanasi", "madurai", "khajuraho", "hampi", "agra", "jaipur", "udaipur", "jaisalmer", "new delhi"];
  const hasHeritage = lowerCities.some(c => heritageCities.some(hc => c.includes(hc)));
  if (hasHeritage) {
    items.add("🧣 Light cotton scarf or bandana (mandatory to cover heads at Golden Temple & active shrines)");
    items.add("👖 Modest ethnic apparel covering knees and shoulders (highly respected at heritage temples)");
    items.add("👟 Easy slip-on slip-off shoes or slides (saves time as shoes are removed outside shrines)");
    items.add("🧴 High UV facial sunscreen & umbrella for long walks around stone forts");
  }

  // Nature Safaris / Adventure
  const hasAdventure = activities.some(a => {
    const name = (a.activity_name || a.custom_name || "").toLowerCase();
    const type = (a.type || "").toLowerCase();
    return name.includes("safari") || name.includes("trek") || name.includes("hike") || type === "adventure" || type === "nature";
  });
  if (hasAdventure) {
    items.add("🦟 Insect repellent spray or roll-on cream (Odomos)");
    items.add("🔦 High-beam pocket flashlight or compact headlamp");
    items.add("🧳 Packable rain poncho or light windcheater jacket");
    items.add("🎒 Ergonomic day-pack (15-20L) with built-in hydration sleeve");
  }

  return Array.from(items);
}

// Helper to generate dynamic fallback transit
function getTransitOptions(fromCity: string, toCity: string) {
  if (TRANSIT_ROUTING_DB[fromCity]?.[toCity]) {
    return TRANSIT_ROUTING_DB[fromCity][toCity];
  }

  const isClose = ["pune", "lonavala", "agra", "jaipur", "rishikesh", "shimla", "hampi", "ooty", "pondicherry", "alleppey", "munnar"].some(
    c => toCity.toLowerCase().includes(c)
  );

  if (isClose) {
    return [
      { mode: "🚆 AC Shatabdi / Express Train", time: "4.5 to 6 Hours", cost: "₹650 Chair Car", details: `Regular direct express route connecting ${fromCity} region with ${toCity}. Daily booking on IRCTC.`, icon: "🚆" },
      { mode: "🚌 Multi-Axle AC Sleeper Bus", time: "6 to 8 Hours", cost: "₹750 Volvo", details: `Overnight premium sleeper coach. Departures booked via redBus or Abhibus from ${fromCity}.`, icon: "🚌" },
      { mode: "🚗 Self-Drive Highway Trip", time: "5 to 7 Hours", cost: "₹3,200 Fuel", details: `Travel along smooth National Highways. Great road options for car rentals or private cabs.`, icon: "🚗" }
    ];
  } else {
    return [
      { mode: "✈️ Direct / Connecting Flight", time: "2 to 3.5 Hours", cost: "₹4,500 average", details: `Quickest journey from ${fromCity} airport to closest airport near ${toCity}, followed by local taxi.`, icon: "✈️" },
      { mode: "🚆 Overnight AC Superfast Train", time: "14 to 22 Hours", cost: "₹1,600 AC 3-Tier", details: `Long-distance express train with sleeper berths. Ideal for overnight travel. Book on IRCTC.`, icon: "🚆" },
      { mode: "🚌 Interstate AC Volvo Bus", time: "16+ Hours", cost: "₹1,450", details: `Long-distance high-comfort bus routes with dinner rest-stops. Check operators on redBus.`, icon: "🚌" }
    ];
  }
}

export default function InvoicePage() {
  const { id } = useParams() as { id: string };
  const [data, setData] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startCity, setStartCity] = useState("New Delhi");

  useEffect(() => {
    fetch(`/api/invoice?tripId=${id}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); });
  }, [id]);

  const handlePrint = () => window.print();

  if (loading) return <div style={{ padding: "3rem", color: "var(--text-muted)", textAlign: "center", minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Loading your travel invoice & summaries...</div>;
  if (!data || !data.trip) return <div style={{ padding: "2rem", color: "var(--accent)", textAlign: "center" }}>⚠️ Travel Invoice not found. Please build a trip first.</div>;

  const { trip, stops, activities, costs, hotels, summary } = data;
  const uniqueCities = Array.from(new Set(stops.map(s => s.city_name).filter(Boolean)));
  const invoiceNum = `TL-${id.slice(0, 8).toUpperCase()}`;
  const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });

  const packingList = getPackingSuggestions(uniqueCities, activities);

  return (
    <div className="fade-in">
      {/* Controls */}
      <div className={`${styles.controls} no-print`} style={{ marginBottom: "2rem" }}>
        <div>
          <span className="badge badge-success" style={{ marginBottom: "0.375rem" }}>🔒 Trip Finalized</span>
          <h1 className="page-title" style={{ fontSize: "1.75rem", fontWeight: 900 }}>📄 Final Travel Invoice</h1>
          <p className="page-subtitle" style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>Download receipt, review customized packing guides, and inspect your travel route maps</p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={handlePrint} id="print-invoice-btn" style={{ padding: "0.75rem 1.25rem", fontWeight: 700 }}>🖨️ Print / Download PDF</button>
          <Link href={`/trips/${id}`} className="btn btn-secondary" style={{ padding: "0.75rem 1.25rem" }}>← Back to Trip Hub</Link>
        </div>
      </div>

      {/* Invoice Document (Designed to print clean on white base) */}
      <div className={styles.invoiceDoc} id="invoice-document" style={{ marginBottom: "3rem" }}>
        {/* Header */}
        <div className={styles.invoiceHeader}>
          <div className={styles.brandBlock}>
            <div className={styles.brandLogo}>✈</div>
            <div>
              <div className={styles.brandName}>Traveloop</div>
              <div className={styles.brandTagline}>India Travel Planner</div>
            </div>
          </div>
          <div className={styles.invoiceMeta}>
            <div className={styles.invoiceTitle}>OFFICIAL TRAVEL INVOICE</div>
            <div className={styles.invoiceNum}>#{invoiceNum}</div>
            <div className={styles.invoiceDate}>Date: {today}</div>
          </div>
        </div>

        {/* Trip Info */}
        <div className={styles.tripInfo}>
          <div className={styles.infoBlock}>
            <div className={styles.infoLabel}>BILLED TO</div>
            <div className={styles.infoValue}>{trip.user_name}</div>
            <div className={styles.infoSub}>{trip.user_email}</div>
          </div>
          <div className={styles.infoBlock}>
            <div className={styles.infoLabel}>TRIP SUMMARY</div>
            <div className={styles.infoValue}>{trip.title}</div>
            <div className={styles.infoSub}>{trip.start_date && `${trip.start_date} → ${trip.end_date || "—"}`}</div>
          </div>
          <div className={styles.infoBlock}>
            <div className={styles.infoLabel}>DESTINATIONS</div>
            <div className={styles.infoValue}>{uniqueCities.join(", ") || "India"}</div>
            <div className={styles.infoSub}>{stops.length} itinerary stop{stops.length !== 1 ? "s" : ""}</div>
          </div>
        </div>

        {/* Hotel Stays Table */}
        {hotels.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>🏨 Accommodation Summary</div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Hotel</th><th>City</th><th>Room Type</th><th>Dates</th><th>Nights</th><th>Rate/Night</th><th>Total</th>
                </tr>
              </thead>
              <tbody>
                {hotels.map((h, i) => (
                  <tr key={i}>
                    <td>
                      <div className={styles.itemName}>{h.hotel_name}</div>
                      {h.confirmation_number && <div className={styles.itemSub}>Ref: {h.confirmation_number}</div>}
                    </td>
                    <td>{h.city_name}</td>
                    <td>{h.room_type || "Standard"}</td>
                    <td>{h.check_in_date || "—"} → {h.check_out_date || "—"}</td>
                    <td className={styles.numCol}>{h.total_nights}</td>
                    <td className={styles.numCol}>₹{h.cost_per_night.toLocaleString("en-IN")}</td>
                    <td className={styles.numCol}><strong>₹{(h.total_nights * h.cost_per_night).toLocaleString("en-IN")}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Activities Table */}
        {activities.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>🎯 Sights & Experiences Booked</div>
            <table className={styles.table}>
              <thead>
                <tr><th>Activity Description</th><th>Category</th><th>Cost Breakdown</th></tr>
              </thead>
              <tbody>
                {activities.map((a, i) => (
                  <tr key={i}>
                    <td className={styles.itemName}>{a.custom_name || a.activity_name}</td>
                    <td><span style={{ textTransform: "capitalize", fontSize: "0.8rem", padding: "0.15rem 0.4rem", borderRadius: "4px", background: "#f3f4f6" }}>{a.type}</span></td>
                    <td className={styles.numCol}><strong>₹{(a.custom_cost ?? a.base_cost ?? 0).toLocaleString("en-IN")}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Extra Costs */}
        {costs.length > 0 && (
          <div className={styles.section}>
            <div className={styles.sectionTitle}>📋 Miscellaneous Notepad Expenses</div>
            <table className={styles.table}>
              <thead>
                <tr><th>Category</th><th>Expense Details</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {costs.map((c, i) => (
                  <tr key={i}>
                    <td>{CAT_ICONS[c.category] || "📦"} {c.category.charAt(0).toUpperCase() + c.category.slice(1)}</td>
                    <td className={styles.itemSub}>{c.notes || "Noted expense"}</td>
                    <td className={styles.numCol}><strong>₹{c.amount.toLocaleString("en-IN")}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Summary Box */}
        <div className={styles.summaryBox}>
          <div className={styles.summaryRows}>
            <div className={styles.summaryRow}><span>🏨 Accommodation Cost</span><span>₹{summary.hotelTotal.toLocaleString("en-IN")}</span></div>
            <div className={styles.summaryRow}><span>🎯 Activities & Bookings</span><span>₹{summary.actTotal.toLocaleString("en-IN")}</span></div>
            <div className={styles.summaryRow}><span>✈️ Estimated Transit Tolls</span><span>₹{summary.transportTotal.toLocaleString("en-IN")}</span></div>
            {summary.extraTotal > 0 && <div className={styles.summaryRow}><span>📦 Other Expenses</span><span>₹{summary.extraTotal.toLocaleString("en-IN")}</span></div>}
            <div className={styles.divider} />
            <div className={`${styles.summaryRow} ${styles.grandTotal}`}>
              <span>ESTIMATED TOTAL</span>
              <span>₹{summary.grandTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.invoiceFooter}>
          <p>Generated securely via Traveloop — Premium India Itinerary Planner.</p>
          <p>Thank you for traveling with us. Enjoy your holiday!</p>
        </div>
      </div>

      {/* Interactive live features (Hidden in Print Mode) */}
      <div className="no-print" style={{ display: "flex", flexDirection: "column", gap: "2.5rem", marginTop: "3rem" }}>
        
        {/* ✈️ Section 1: Travel Transit Router */}
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "2.5rem", borderRadius: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h2 style={{ fontSize: "1.5rem", fontWeight: 900, color: "white", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span>✈️</span> Destination Route Planner
              </h2>
              <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                Find out the best way to reach your finalized destinations with Bus, Train, and Flights!
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 700 }}>Starting Hub:</span>
              <select 
                value={startCity} 
                onChange={(e) => setStartCity(e.target.value)}
                style={{ 
                  background: "var(--bg-input)", 
                  border: "1px solid var(--border)", 
                  borderRadius: "10px", 
                  padding: "0.5rem 1rem", 
                  color: "white", 
                  fontFamily: "inherit",
                  outline: "none",
                  cursor: "pointer"
                }}
              >
                <option value="New Delhi">New Delhi 🇮🇳</option>
                <option value="Mumbai">Mumbai 🌊</option>
                <option value="Bengaluru">Bengaluru 💻</option>
              </select>
            </div>
          </div>

          {uniqueCities.length === 0 ? (
            <p className="text-sm text-muted">Please add cities to your trip to calculate transit routes.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {uniqueCities.map((city) => {
                const routes = getTransitOptions(startCity, city);
                return (
                  <div key={city} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)", padding: "1.5rem", borderRadius: "16px" }}>
                    <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "white", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      🗺️ How to reach {city} (From {startCity})
                    </h3>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
                      {routes.map((rt, idx) => (
                        <div key={idx} style={{ background: "var(--bg-input)", border: "1px solid var(--border)", padding: "1.25rem", borderRadius: "12px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <span style={{ fontSize: "0.95rem", fontWeight: 800, color: "white" }}>{rt.icon} {rt.mode}</span>
                            <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--success)" }}>{rt.cost}</span>
                          </div>
                          <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: "1.4", marginBottom: "0.75rem" }}>{rt.details}</p>
                          <div style={{ fontSize: "0.75rem", color: "var(--primary-light)", fontWeight: 700 }}>
                            ⏱️ Est. Travel Duration: {rt.time}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 🎒 Section 2: Smart Packing Advisor */}
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "2.5rem", borderRadius: "24px" }}>
          <div style={{ marginBottom: "1.5rem" }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 900, color: "white", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>🎒</span> Smart Packing Checklist
            </h2>
            <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
              Based on your specific itinerary of {uniqueCities.join(", ") || "Indian cities"} and planned activities, make sure you don't forget these essential items!
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.5rem" }}>
            {/* Essentials Checklist */}
            <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)", padding: "1.5rem", borderRadius: "16px" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--primary-light)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                🎯 Required Gear & Clothing
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {packingList.map((item, index) => (
                  <label key={index} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", fontSize: "0.85rem", color: "var(--text-secondary)", cursor: "pointer", userSelect: "none" }}>
                    <input type="checkbox" style={{ marginTop: "0.15rem", width: "16px", height: "16px", accentColor: "var(--primary)" }} />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Smart Travel Tips and Weather Warnings */}
            <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)", padding: "1.5rem", borderRadius: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "var(--accent)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  💡 Local Traveler Wisdom
                </h3>
                <ul style={{ paddingLeft: "1.25rem", margin: 0, fontSize: "0.825rem", color: "var(--text-muted)", lineHeight: "1.6", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <li><strong>Respect Places of Worship:</strong> Several shrines in India require feet bare and shoulders covered. Always keep a loose pocket scarf ready.</li>
                  <li><strong>Pre-Download Maps:</strong> Connectivity in hilly domains (like Leh, Munnar, or Manali) can be erratic. Pre-save Google maps of your path.</li>
                  <li><strong>Active Hydration:</strong> Tap water is generally not safe for direct drinking. Stick to sealed bottled water or verified mineral filtration points.</li>
                  <li><strong>Haggling Tips:</strong> For local rickshaws and street bazaars (CP, Jaipur, Goa), mild bargaining of up to 25-30% is perfectly acceptable.</li>
                </ul>
              </div>
              <div style={{ marginTop: "1.5rem", padding: "1rem", background: "rgba(255,107,107,0.08)", border: "1px solid rgba(255,107,107,0.2)", borderRadius: "10px", fontSize: "0.75rem", color: "var(--accent)" }}>
                📢 <strong>Weather Note:</strong> Double-check local forecast guides before flying. Monsoon rains can disrupt road travel routes in Kerala & Himalayan slopes.
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
