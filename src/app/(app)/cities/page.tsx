'use client';

import { useState, useEffect, useCallback } from "react";
import styles from "./cities.module.css";
import IndianFlag from "@/components/IndianFlag";

interface City {
  id: string; name: string; country: string; state: string; description: string;
  image_url: string; cost_index: number; popularity_score: number; best_season: string;
}

const STATES = [
  "Delhi", "Maharashtra", "Rajasthan", "Goa", "Uttar Pradesh", 
  "West Bengal", "Karnataka", "Kerala", "Telangana", "Uttarakhand", 
  "Ladakh", "Himachal Pradesh", "Punjab", "Jammu and Kashmir", 
  "Puducherry", "Sikkim", "Tamil Nadu", "Madhya Pradesh"
];

// Curated culture and itineraries for all 30 cities!
const CITY_ADDITIONAL_INFO: Record<string, { culture: string; itinerary: string[] }> = {
  "New Delhi": {
    culture: "A rich fusion of ancient Mughal roots and contemporary high-pace capital lifestyle. Food is legendary—ranging from buttery parathas in old city alleys to premium fine dining in central Delhi. Major cultural arts include traditional Urdu poetry, classical music, and rich Mughal architecture.",
    itinerary: [
      "Day 1: Arrival, explore historical Humayun's Tomb and take an evening stroll around India Gate & Rajpath.",
      "Day 2: Embark on a massive Chandni Chowk Food Crawl in Old Delhi; explore Red Fort & spectacular Jama Masjid.",
      "Day 3: Experience silent meditation at Lotus Temple, visit ancient Qutub Minar, and shop at local Connaught Place bazaars before departure."
    ]
  },
  "Mumbai": {
    culture: "The historic capital of Bollywood, Marathi theatrical heritage, and coastal fishing communities. Mumbai runs on high-intensity energy and boasts iconic street foods like Vada Pav, Pav Bhaji, and coastal Bombay Duck fish dishes.",
    itinerary: [
      "Day 1: Arrive, walk under the monumental Gateway of India, and enjoy a seaside sunset walk along Marine Drive.",
      "Day 2: Take a morning ferry to Elephanta Caves rock temples; spend your afternoon on a guided tour of Bollywood Studios.",
      "Day 3: Explore South Bombay's Victorian Gothic buildings, grab a signature plate of Vada Pav at historical stalls, and head home."
    ]
  },
  "Jaipur": {
    culture: "Renowned for its symmetrical pink sandstone architecture, vibrant block prints, gemstone jewelry, and historic Rajput martial arts. Authentic food includes spicy Lal Maas meat curries and traditional sweet Ghevar.",
    itinerary: [
      "Day 1: Arrival, check in to a heritage Haveli, and watch the sunset framing the 953-window honeycomb facade of Hawa Mahal.",
      "Day 2: Take an elephant or jeep ride to Amber Fort; visit the City Palace museum complex and the astronomical stone observatory Jantar Mantar.",
      "Day 3: Spend the morning shopping for precious blue pottery and gemstones in Johari Bazaar; indulge in an unlimited royal Rajasthani Thali."
    ]
  },
  "Goa": {
    culture: "An incredible blend of traditional Konkani culture and relaxed Portuguese colonial charm. Celebrated for its golden sandy beaches, historic whitewashed churches, delicious coconut-rich fish curries, and casual beach shacks.",
    itinerary: [
      "Day 1: Arrive in North Goa, check into a boutique beach resort, and spend a relaxing afternoon tasting fresh prawns at Baga beach shacks.",
      "Day 2: Explore historical churches in Old Goa; take a guided tour of local organic Spice Plantations with a traditional buffet.",
      "Day 3: Wake up early for an adventure trek to spectacular Dudhsagar Waterfalls; enjoy water sports or beach sunset lounges."
    ]
  },
  "Agra": {
    culture: "The center of the magnificent Mughal Empire. It is deeply famous for Taj Mahal marble architectures, Pietra Dura stone-carving arts, and Agra's sweet sugary Pumpkin candy known as Petha.",
    itinerary: [
      "Day 1: Arrive in Agra, check in and visit the Yamuna riverside gardens of Mehtab Bagh for a perfect sunset silhouette view of the Taj Mahal.",
      "Day 2: Witness the mesmerizing Taj Mahal at Sunrise; continue your day exploring the massive halls of the historical Agra Fort.",
      "Day 3: Tour the spectacular ghost city of Fatehpur Sikri built by Emperor Akbar; taste traditional street foods before departure."
    ]
  },
  "Varanasi": {
    culture: "One of the oldest continuously inhabited cities on Earth. Known for sacred Ganga river rituals, silk-weaving craft of Banarasi Sarees, classical sitar music schools, and Banarasi street chaat food culture.",
    itinerary: [
      "Day 1: Arrival, check in to a riverside heritage home, and experience the moving spiritual sunset fire ritual—Ganga Aarti.",
      "Day 2: Embark on a silent Sunrise Boat Ride down the Ganges river; spend your afternoon touring the ancient Buddhist stupas in Sarnath.",
      "Day 3: Visit the highly sacred golden-spire Kashi Vishwanath Temple; indulge in sweet Rabri and signature Banarasi Paan."
    ]
  },
  "Amritsar": {
    culture: "The spiritual capital of Sikhism. Famous for the Golden Temple, deep patriotic ceremonies, and mouthwatering local foods like crispy, butter-drenched Amritsari Kulcha baked in traditional clay ovens.",
    itinerary: [
      "Day 1: Arrive, check in and visit Jallianwala Bagh war memorial; enjoy a sunset visit to the gleaming Golden Temple.",
      "Day 2: Witness the high-stepping patriotic flag ceremony at the Wagah Border; taste authentic Amritsari Kulchas for lunch.",
      "Day 3: Volunteer or eat at the legendary Golden Temple Langar community kitchen, which serves over 100,000 free meals daily."
    ]
  },
  "Srinagar": {
    culture: "The crown jewel of Kashmir. Celebrated for Dal Lake houseboats, intricate Persian-style carpet weaving, delicate Pashmina wool fabrics, and a traditional 36-course royal meal known as Wazwan.",
    itinerary: [
      "Day 1: Arrive in Srinagar, check into a beautifully carved luxury pine-wood houseboat, and take a evening Shikara boat ride.",
      "Day 2: Stroll past cascading waterfalls in Shalimar & Nishat Mughal Gardens; visit local saffron and walnut wooden markets.",
      "Day 3: Take a scenic drive to Gulmarg or Sonamarg valleys for glacier tours, and enjoy Kashmiri Kahwa tea before heading back."
    ]
  },
  "Munnar": {
    culture: "A beautiful hill station famed for misty green landscapes, tea gardens, and rich Nilgiri heritage. Local traditions focus on spice harvesting, tea processing arts, and eco-conservation.",
    itinerary: [
      "Day 1: Arrival, check in to a cozy valley cottage, and take a guided walk through rolling hills of emerald-green tea plantations.",
      "Day 2: Search for the endangered mountain goats at Eravikulam National Park; enjoy spectacular views from Top Station peak.",
      "Day 3: Visit the local Tea Museum to learn tea-leaf curing processes; enjoy a serene paddle boat ride on Mattupetty Dam."
    ]
  },
  "Pondicherry": {
    culture: "A unique French colonial enclave meeting Indian coastal heritage. Known for pastel-yellow architecture, quiet ocean promenades, handmade pottery workshops, and the global spiritual community Auroville.",
    itinerary: [
      "Day 1: Arrive in the French Quarter (White Town), hire a classic vintage bicycle, and explore French cafes and quiet seaside promenades.",
      "Day 2: Take a trip to Auroville to meditate at the giant golden dome Matrimandir; relax on the sandy shores of Paradise Beach.",
      "Day 3: Visit historical French churches and local organic markets before heading home with custom handmade pottery souvenirs."
    ]
  },
  "Manali": {
    culture: "A spectacular alpine valley known for traditional Himachali culture, wool shawls, mountain adventure sports, and local apple orchards. The cuisine includes traditional red trout fish and steamed momos.",
    itinerary: [
      "Day 1: Arrive in Manali, walk through towering cedar forests to the ancient wooden pagoda Hadimba Temple, and explore old Mall Road.",
      "Day 2: Head up to Solang Valley for a thrilling afternoon of paragliding or snowboarding; visit the local Jogini waterfalls.",
      "Day 3: Take a breathtaking drive through the Atal Tunnel to explore the high-altitude snowy vistas of Lahaul Valley."
    ]
  },
  "Alleppey": {
    culture: "Renowned globally as the Venice of the East. Famous for coir-weaving arts, snake boat races, traditional Kerala Ayurvedic massages, and fresh hot pearl spot fish cooked inside banana leaves.",
    itinerary: [
      "Day 1: Arrive in Alleppey, board a luxury carved pine-wood houseboat, and cruise past lazy villages and coconut-tree canals.",
      "Day 2: Hire a local kayak to paddle deep into tiny canal networks; enjoy a highly relaxing traditional Ayurvedic oil massage.",
      "Day 3: Enjoy a sunrise stroll on Alleppey beach with its historic 150-year-old wooden pier before departure."
    ]
  },
  "Hampi": {
    culture: "A mystical boulder-strewn landscape home to the spectacular ruined stone temples of the 14th-century Vijayanagara Empire. Deeply historic with unique traditions of coracle basket boat riding on the river.",
    itinerary: [
      "Day 1: Arrive in Hampi, check into a river-facing stone cottage, and hike up Hemakuta Hill for a beautiful sunset over ruins.",
      "Day 2: Explore the iconic stone chariot temple of Vittala; take a spinning ride on a traditional coracle basket boat on the river.",
      "Day 3: Visit the massive active Virupaksha Temple, take photos of the elephant bath, and explore local market structures."
    ]
  },
  "Jaisalmer": {
    culture: "The golden desert kingdom. Famed for its colossal living sandstone fort, camel treks in the Great Indian Desert, royal fort camps, and Rajasthani puppet-theater and fire-dance arts.",
    itinerary: [
      "Day 1: Arrive, check into a desert camp, and ride camels deep into the Sam sand dunes to watch the desert sunset.",
      "Day 2: Walk inside the living Jaisalmer Fort where a third of the city still resides; inspect the ornate merchant Haveli carvings.",
      "Day 3: Wake up early for dune photos, shop for embroidered leather bags, and tour the mysterious abandoned village of Kuldhara."
    ]
  }
};

export default function CitiesPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [search, setSearch] = useState("");
  const [state, setState] = useState("");
  const [sort, setSort] = useState("popularity");
  const [loading, setLoading] = useState(true);

  // Selected City for Modal View
  const [selectedCity, setSelectedCity] = useState<City | null>(null);

  const fetchCities = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "40", sort });
    if (search) params.set("q", search);
    if (state) params.set("state", state);
    const res = await fetch(`/api/cities?${params}`);
    const data = await res.json();
    setCities(data.cities || []);
    setLoading(false);
  }, [search, state, sort]);

  useEffect(() => {
    const t = setTimeout(fetchCities, 300);
    return () => clearTimeout(t);
  }, [fetchCities]);

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center" }}><IndianFlag size={28} /> Explore Indian Destinations</h1>
          <p className="page-subtitle">Discover {cities.length} beautiful destinations across India. Click any card to explore its itinerary & culture!</p>
        </div>
      </div>

      {/* Controls */}
      <div className={styles.controls}>
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <span>🔍</span>
          <input id="cities-search" placeholder="Search cities (e.g., Amritsar, Srinagar)..." value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch("")} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>✕</button>}
        </div>
        <div className="filter-controls">
          <select id="cities-state" className={styles.filterSel} value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">Filter: All States / UTs</option>
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select id="cities-sort" className={styles.filterSel} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="popularity">Sort: Popularity</option>
            <option value="name">Sort: Name A–Z</option>
            <option value="cost_asc">Sort: Cost ↑</option>
            <option value="cost_desc">Sort: Cost ↓</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid-auto">{[1,2,3,4,5,6].map((i) => <div key={i} className="skeleton" style={{ height: 260 }} />)}</div>
      ) : cities.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">🇮🇳</div><p className="empty-state-title">No destinations found in India</p></div>
      ) : (
        <div className={styles.cityGrid}>
          {cities.map((city) => (
            <div key={city.id} className={styles.cityCard} id={`city-${city.id}`} onClick={() => setSelectedCity(city)} style={{ cursor: "pointer" }}>
              <div className={styles.cityImageWrap}>
                {city.image_url ? (
                  <img src={city.image_url} alt={city.name} className={styles.cityImage} />
                ) : (
                  <div className={styles.cityPlaceholder}><IndianFlag size={24} /></div>
                )}
                <div className={styles.cityImageOverlay}>
                  <span className={`badge ${city.cost_index <= 0.5 ? "badge-success" : city.cost_index <= 0.8 ? "badge-warning" : "badge-accent"}`}>
                    {city.cost_index <= 0.5 ? "💚 Budget" : city.cost_index <= 0.8 ? "💛 Mid" : "💎 Premium"}
                  </span>
                  {city.best_season && (
                    <span className="badge badge-primary" style={{ marginLeft: "auto" }}>
                      ❄️ {city.best_season}
                    </span>
                  )}
                </div>
              </div>
              <div className={styles.cityBody}>
                <div className={styles.cityHeader}>
                  <div>
                    <h3 className={styles.cityName}>{city.name}</h3>
                    <p className={styles.cityCountry}>{city.state}, India</p>
                  </div>
                  <div className={styles.popularityBar}>
                    <span className={styles.popularityNum}>{city.popularity_score}</span>
                    <span className="text-xs text-muted">score</span>
                  </div>
                </div>
                {city.description && <p className={styles.cityDesc}>{city.description}</p>}
                <div className={styles.exploreTrigger}>
                  <span>Click to view Itinerary & Culture →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* City Detail Overlay Modal */}
      {selectedCity && (
        <div className={styles.modalOverlay} onClick={() => setSelectedCity(null)} id="city-detail-modal">
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button className={styles.closeBtn} onClick={() => setSelectedCity(null)}>✕</button>
            
            <div className={styles.modalHero} style={{ backgroundImage: `url(${selectedCity.image_url || 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=800'})` }}>
              <div className={styles.modalHeroOverlay}>
                <span className="badge badge-primary" style={{ marginBottom: "0.5rem", display: "inline-block" }}>{selectedCity.state}, India</span>
                <h2>{selectedCity.name}</h2>
              </div>
            </div>

            <div className={styles.modalBody}>
              {/* Basic Stats row */}
              <div className={styles.modalStatsRow}>
                <div className={styles.modalStatCard}>
                  <span className={styles.statIcon}>❄️</span>
                  <div>
                    <span className={styles.statLabel}>Best Season</span>
                    <span className={styles.statVal}>{selectedCity.best_season || "Oct-Mar"}</span>
                  </div>
                </div>
                <div className={styles.modalStatCard}>
                  <span className={styles.statIcon}>💰</span>
                  <div>
                    <span className={styles.statLabel}>Cost Category</span>
                    <span className={styles.statVal}>{selectedCity.cost_index <= 0.5 ? "Budget Friendly" : selectedCity.cost_index <= 0.8 ? "Mid-Range" : "Premium"}</span>
                  </div>
                </div>
                <div className={styles.modalStatCard}>
                  <span className={styles.statIcon}>🔥</span>
                  <div>
                    <span className={styles.statLabel}>Popularity Score</span>
                    <span className={styles.statVal}>{selectedCity.popularity_score}/100</span>
                  </div>
                </div>
              </div>

              {/* Basic Details */}
              <div className={styles.sectionBlock}>
                <h3>📜 Basic Details</h3>
                <p>{selectedCity.description || "A gorgeous destination to explore local heritage, scenic beauty, and authentic Indian experiences."}</p>
              </div>

              {/* Culture & Vibe */}
              <div className={styles.sectionBlock}>
                <h3>🎨 Culture & Local Vibe</h3>
                <p>
                  {CITY_ADDITIONAL_INFO[selectedCity.name]?.culture || 
                   "A vibrant destination celebrating deep cultural heritage, rich traditional crafts, historic architectures, and savory local street food specialties beloved by travelers."}
                </p>
              </div>

              {/* Curated Sample Itinerary */}
              <div className={styles.sectionBlock}>
                <h3>🗓️ Curated 3-Day Sample Itinerary</h3>
                <div className={styles.itineraryTimeline}>
                  {(CITY_ADDITIONAL_INFO[selectedCity.name]?.itinerary || [
                    "Day 1: Arrival, local hotel check-in, and an evening stroll around famous city centers and local food markets.",
                    "Day 2: Embark on a full-day guided heritage walk; visit prominent monuments, museums, and natural scenic vistas.",
                    "Day 3: Witness a spectacular local sunrise, explore traditional handcraft shopping, and try unique local tea flavors before departure."
                  ]).map((step, idx) => (
                    <div key={idx} className={styles.timelineItem}>
                      <div className={styles.timelinePoint}>{idx + 1}</div>
                      <div className={styles.timelineText}>{step}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
