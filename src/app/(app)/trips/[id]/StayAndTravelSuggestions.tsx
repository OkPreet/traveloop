'use client';

import { useState } from "react";
import styles from "./trip.module.css";

interface CityStayAndTravel {
  cityName: string;
}

// 🏨 Curated Hotels Data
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

// ✈ Curated Travel Modes from Home City to Destination
const TRAVEL_DATA: Record<string, Record<string, Array<{ mode: string; time: string; cost: string; route: string }>>> = {
  "New Delhi": {
    "Jaipur": [
      { mode: "🚗 Road/Expressway", time: "4.5 Hours", cost: "₹1,200 Fuel / Toll", route: "Via newly opened Delhi-Jaipur NE4 Expressway. Very fast road conditions." },
      { mode: "🚆 Train (Vande Bharat)", time: "4 Hours", cost: "₹950 Chair Car", route: "Direct daily premium express from New Delhi Station to Jaipur Junction." },
      { mode: "✈ Flight", time: "55 Mins", cost: "₹3,200", route: "Direct flights from Indira Gandhi IGI Airport to Sanganer Airport." }
    ],
    "Goa": [
      { mode: "✈ Flight", time: "2.5 Hours", cost: "₹5,500", route: "Direct daily flight options to MOPA Manohar International Airport." },
      { mode: "🚆 Train (Rajdhani Express)", time: "24 Hours", cost: "₹2,800 AC Tier", route: "Scenic rail route through the Konkan region coast." }
    ],
    "Agra": [
      { mode: "🚗 Road (Yamuna Expressway)", time: "3 Hours", cost: "₹800 Fuel/Toll", route: "Fast concrete expressway route. Clean toll stops along the way." },
      { mode: "🚆 Train (Gatimaan Express)", time: "1.5 Hours", cost: "₹750 Executive", route: "India's fastest passenger train with onboard catering service." }
    ],
    "Leh": [
      { mode: "✈ Flight", time: "1 Hour 20 Mins", cost: "₹6,000", route: "Stunning aerial flight over snowpeaks. Fly from Delhi to Leh Airport." },
      { mode: "🚗 Road (Manali-Leh Route)", time: "2 Days Route", cost: "₹15,000 SUV Car", route: "Adventure mountain drive over five high altitude passes (Open Jun-Sep)." }
    ],
    "Amritsar": [
      { mode: "🚆 Train (Vande Bharat)", time: "5.5 Hours", cost: "₹1,100", route: "Premium daily morning chair-car express to Amritsar Junction." },
      { mode: "🚗 Road Trip", time: "7.5 Hours", cost: "₹2,500 Fuel", route: "Drive along the historical Grand Trunk road via Ambala & Ludhiana." }
    ],
    "Srinagar": [
      { mode: "✈ Flight", time: "1 Hour 15 Mins", cost: "₹4,800", route: "Direct scenic flight into Srinagar Sheikh ul-Alam Airport." }
    ]
  },
  "Mumbai": {
    "Goa": [
      { mode: "✈ Flight", time: "1 Hour 5 Mins", cost: "₹2,800", route: "Hourly flight departures from Mumbai Chhatrapati Shivaji Airport." },
      { mode: "🚆 Train (Tejas Express)", time: "8.5 Hours", cost: "₹1,400 Premium", route: "Semi high-speed train featuring snack boxes and LCD screens." },
      { mode: "🚗 Self-Drive Car", time: "10.5 Hours", cost: "₹3,500 Fuel", route: "Drive along NH48 with scenic lunch stops at Kolhapur." }
    ],
    "Jaipur": [
      { mode: "✈ Flight", time: "1.5 Hours", cost: "₹4,500", route: "Direct flight to Jaipur Sanganer Airport." },
      { mode: "🚆 Train (Duronto Express)", time: "16 Hours", cost: "₹2,100 AC 3-Tier", route: "Superfast non-stop rail route connecting Mumbai Central to Jaipur." }
    ],
    "Munnar": [
      { mode: "✈ Flight to Kochi", time: "1 Hour 45 Mins", cost: "₹3,500", route: "Fly to Kochi (COK) then rent a mountain taxi (3.5 Hours drive to Munnar)." }
    ],
    "Pune": [
      { mode: "🚗 Road Trip", time: "3 Hours", cost: "₹600 Toll/Fuel", route: "Scenic drive via Mumbai-Pune Expressway." }
    ]
  },
  "Bengaluru": {
    "Munnar": [
      { mode: "🚌 Sleeper Bus", time: "10 Hours", cost: "₹1,200 Multi-Axle", route: "Overnight luxury bus direct to Munnar valley center." },
      { mode: "🚗 Road Trip", time: "8.5 Hours", cost: "₹4,500 Fuel", route: "Drive down via Salem, Udumalpet ghat roads. Spot wild deer on route." }
    ],
    "Goa": [
      { mode: "✈ Flight", time: "1 Hour", cost: "₹3,200", route: "Direct daily hop flights to Goa MOPA airport." },
      { mode: "🚆 Train (KSR Express)", time: "13 Hours", cost: "₹1,100 AC", route: "Overnight journey passing through beautiful Castle Rock ghats." }
    ],
    "Hampi": [
      { mode: "🚆 Train (Hampi Express)", time: "7.5 Hours", cost: "₹650 Sleeper", route: "Overnight direct train from KSR Bengaluru to Hosapete Station (near Hampi)." },
      { mode: "🚗 Road (NH50 Route)", time: "6 Hours", cost: "₹2,200 Fuel", route: "Smooth four-lane national highway via Chitradurga wind farms." }
    ]
  }
};

export default function StayAndTravelSuggestions({ stops }: { stops: Array<{ city_name: string }> }) {
  const [homeCity, setHomeCity] = useState("New Delhi");
  const uniqueCities = Array.from(new Set(stops.map((s) => s.city_name).filter(Boolean)));

  if (uniqueCities.length === 0) return null;

  return (
    <div style={{ marginTop: "3rem", background: "var(--bg-card)", border: "1px solid var(--border)", padding: "2.5rem", borderRadius: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 900, color: "white" }}>🏨 Stay & Route Optimizer</h2>
          <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>Curated hotel stays nearby & best available ways to travel from your home city</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: 700 }}>Select Your Home City:</span>
          <select 
            value={homeCity} 
            onChange={(e) => setHomeCity(e.target.value)}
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

      <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
        {uniqueCities.map((cityName) => {
          const hotels = CURATED_HOTELS[cityName] || [
            { name: `${cityName} Grand Resort`, tier: "Luxury 💎", price: "₹14,000/night", icon: "🏨", perk: "Centrally located premium resort with spectacular views and full spa services." },
            { name: `${cityName} Heritage Stay`, tier: "Mid-Range 💛", price: "₹6,000/night", icon: "🏡", perk: "Cozy rooms, complimentary buffet breakfast, and organic local gardens." },
            { name: `${cityName} Travelers Nest`, tier: "Budget 💚", price: "₹1,500/night", icon: "🛌", perk: "Social hostel rooms, walking distance to primary local landmarks." }
          ];

          const travelModes = TRAVEL_DATA[homeCity]?.[cityName] || [
            { mode: "✈ Flight", time: "2 Hours average", cost: "₹4,500 average", route: `Standard flight route from ${homeCity} to nearby airport, followed by taxi.` },
            { mode: "🚆 Train Express", time: "12 Hours average", cost: "₹1,200 AC Tier", route: `Direct rail express from ${homeCity} to nearest railway terminal.` },
            { mode: "🚗 Road Trip", time: "8 Hours", cost: "₹3,500 Fuel", route: `Drive down via national highways connecting ${homeCity} with ${cityName}.` }
          ];

          return (
            <div key={cityName} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)", padding: "1.75rem", borderRadius: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
                <span style={{ fontSize: "1.5rem" }}>📍</span>
                <h3 style={{ fontSize: "1.25rem", fontWeight: 800, color: "white" }}>{cityName} Planning Hub</h3>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.75rem" }}>
                {/* Hotels Column */}
                <div>
                  <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "var(--primary-light)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    🏨 Recommended Stays
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {hotels.map((htl, idx) => (
                      <div key={idx} style={{ background: "var(--bg-input)", border: "1px solid var(--border)", padding: "1rem", borderRadius: "12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.375rem" }}>
                          <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "white" }}>{htl.icon} {htl.name}</span>
                          <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "0.15rem 0.5rem", borderRadius: "6px", background: "var(--border)", color: "var(--text-secondary)" }}>
                            {htl.tier}
                          </span>
                        </div>
                        <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: "1.4", margin: "0.375rem 0" }}>{htl.perk}</p>
                        <div style={{ marginTop: "0.5rem", fontSize: "0.85rem", fontWeight: 700, color: "var(--success)" }}>
                          Est. Cost: {htl.price}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Travel Modes Column */}
                <div>
                  <h4 style={{ fontSize: "0.95rem", fontWeight: 800, color: "var(--primary-light)", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    🚌 Travel Options (From {homeCity})
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                    {travelModes.map((trv, idx) => (
                      <div key={idx} style={{ background: "var(--bg-input)", border: "1px solid var(--border)", padding: "1rem", borderRadius: "12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.375rem" }}>
                          <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "white" }}>{trv.mode}</span>
                          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--success)" }}>{trv.cost}</span>
                        </div>
                        <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: "1.4", margin: "0.375rem 0" }}>{trv.route}</p>
                        <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--primary-light)", fontWeight: 700 }}>
                          ⏱️ Est. Travel Time: {trv.time}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
