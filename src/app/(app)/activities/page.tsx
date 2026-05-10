'use client';

import { useState, useEffect, useCallback } from "react";
import styles from "./activities.module.css";

interface Activity {
  id: string; name: string; type: string; cost: number;
  duration_hours: number; description: string; city_name: string; city_state: string; country: string;
}

const TYPES = ["adventure", "culture", "food", "relaxation", "shopping", "nature"];
const TYPE_ICONS: Record<string, string> = { adventure: "🏄", culture: "🏛️", food: "🍜", relaxation: "🧘", shopping: "🛍️", nature: "🌿" };
const TYPE_COLORS: Record<string, string> = {
  adventure: "#FF6B6B", culture: "#6C63FF", food: "#FFB84C",
  relaxation: "#43D9AD", shopping: "#a855f7", nature: "#10b981"
};

// Custom preparation rules for all activities!
const ACTIVITY_TIPS: Record<string, { expect: string; gear: string; adventureLevel: string }> = {
  "Scuba Diving & Watersports": {
    expect: "Expect beautiful underwater views of tropical fish and coral reefs. Safe for non-swimmers as tandem professional guides handle all diving operations.",
    gear: "Quick-dry swimwear, waterproof sunscreen, extra change of dry clothes, and a towel.",
    adventureLevel: "High"
  },
  "Golden Temple Langar Ceremony": {
    expect: "Participate in preparing or eating from the world's largest free community kitchen. A highly humbling, calm, and deeply spiritual experience.",
    gear: "Headscarf or clean handkerchief to cover your head (mandatory). Modest clothing covering shoulders and knees.",
    adventureLevel: "Low (Cultural)"
  },
  "Wagah Border Parade": {
    expect: "Incredible patriotic fervor, energetic cheers, high-stepping soldiers, and massive crowd engagement at the international border.",
    gear: "Bottle of water, cap/hat for sun protection, and a camera. Do not carry heavy bags as they are prohibited for security.",
    adventureLevel: "Medium (High Energy)"
  },
  "Dal Lake Shikara Ride": {
    expect: "Floating leisurely along peaceful glass waters while merchants paddle alongside you with flowers, saffron, and wooden artifacts.",
    gear: "Light warm jacket (evenings can get chilly), camera, sunglasses, and pocket cash for floating snacks.",
    adventureLevel: "Low (Highly Relaxing)"
  },
  "Tea Garden Estate Trek": {
    expect: "Hike along steep, beautiful pathways of manicured tea shrubs, with heavy morning dew and sweet eucalyptus scents.",
    gear: "Sturdy grip walking shoes, water bottle, light windbreaker, and insect repellent.",
    adventureLevel: "Medium"
  },
  "French Quarter Bicycle Tour": {
    expect: "Enjoy a historic cycle tour past pastel houses, seaside pathways, and French colonial buildings with stops for croissants.",
    gear: "Comfortable flat shoes, light summer wear, sunglasses, and a camera.",
    adventureLevel: "Medium"
  },
  "Solang Valley Paragliding": {
    expect: "Fly high with a professional pilot, gliding on Himalayan thermal currents. Incredible birds-eye views of snowy peaks and alpine forests.",
    gear: "Warm layers, running/grip shoes, and strap-on sunglasses. Highly recommended to book only in clear wind conditions.",
    adventureLevel: "Extreme"
  },
  "Overnight Houseboat Cruise": {
    expect: "A slow luxury cruise past backwater channels, palm groves, and ducks swimming by. Absolute peace and local Kerala seafood prepared live.",
    gear: "Mosquito repellent, light sandals, sunglasses, and books/music for long lazy hours.",
    adventureLevel: "Low"
  },
  "Coracle Boat Ride on Tungabhadra": {
    expect: "A fun, spinning ride inside a lightweight round basket boat on river pools surrounded by Hampi's ancient monolithic boulders.",
    gear: "Quick-dry clothes, strap-on sandals, and life jackets (provided on site). Secure your mobile phones safely.",
    adventureLevel: "High (Thrilling)"
  },
  "Thar Desert Camel Safari": {
    expect: "Riding across massive wind-blown desert sand dunes as the sun sets, followed by hot tea and campfire cultural dances.",
    gear: "Long cotton trousers, sunglasses, a scarf to wrap around your face during desert winds, and a warm fleece for cold desert nights.",
    adventureLevel: "High"
  }
};

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("name");
  const [loading, setLoading] = useState(true);

  // Selected Activity for Modal View
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100", sort });
    if (search) params.set("q", search);
    if (type) params.set("type", type);
    const res = await fetch(`/api/activities?${params}`);
    const data = await res.json();
    setActivities(data.activities || []);
    setLoading(false);
  }, [search, type, sort]);

  useEffect(() => {
    const t = setTimeout(fetchActivities, 300);
    return () => clearTimeout(t);
  }, [fetchActivities]);

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🎯 Activity Explorer</h1>
          <p className="page-subtitle">Discover {activities.length} amazing experiences and things to do in India. Click any activity to view local prep tips!</p>
        </div>
      </div>

      {/* Type filters */}
      <div className={styles.typePills}>
        <button className={`${styles.typePill} ${type === "" ? styles.typePillActive : ""}`} onClick={() => setType("")} id="type-all">All</button>
        {TYPES.map((t) => (
          <button key={t} className={`${styles.typePill} ${type === t ? styles.typePillActive : ""}`} onClick={() => setType(t)} id={`type-${t}`} style={type === t ? { background: TYPE_COLORS[t], borderColor: TYPE_COLORS[t] } : {}}>
            {TYPE_ICONS[t]} {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Search + Sort controls */}
      <div className={styles.controls}>
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <span>🔍</span>
          <input id="activities-search" placeholder="Search activities or cities..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filter-controls">
          <select id="activities-sort" className={styles.filterSel} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">Sort by Name</option>
            <option value="cost_asc">Sort by Cost ↑</option>
            <option value="cost_desc">Sort by Cost ↓</option>
            <option value="duration">Sort by Duration</option>
          </select>
        </div>
      </div>

      {/* Results list */}
      {loading ? (
        <div>{[1,2,3,4,5].map((i) => <div key={i} className="skeleton mt-1" style={{ height: 72 }} />)}</div>
      ) : activities.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">🎯</div><p className="empty-state-title">No activities found</p></div>
      ) : (
        <div className={styles.actList}>
          {activities.map((act) => (
            <div key={act.id} className={styles.actRow} id={`activity-${act.id}`} onClick={() => setSelectedActivity(act)} style={{ cursor: "pointer" }}>
              <div className={styles.actIcon} style={{ background: `${TYPE_COLORS[act.type]}20`, color: TYPE_COLORS[act.type] }}>
                {TYPE_ICONS[act.type] || "🎯"}
              </div>
              <div className={styles.actInfo}>
                <h3 className={styles.actName}>{act.name}</h3>
                <p className={styles.actDetails}>{act.city_name}, {act.city_state || "India"} · {act.duration_hours}h · <span style={{ color: TYPE_COLORS[act.type], textTransform: "capitalize" }}>{act.type}</span></p>
                {act.description && <p className={styles.actDesc}>{act.description}</p>}
              </div>
              <div className={styles.actCost}>
                <span className={styles.actCostNum}>₹{act.cost}</span>
                <span className="text-xs text-muted">per person</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Activity Details Modal Overlay */}
      {selectedActivity && (
        <div className={styles.modalOverlay} onClick={() => setSelectedActivity(null)} id="activity-detail-modal">
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <button className={styles.closeBtn} onClick={() => setSelectedActivity(null)}>✕</button>

            <div className={styles.modalHeaderBlock}>
              <div className={styles.modalIconBadge} style={{ background: `${TYPE_COLORS[selectedActivity.type]}15`, color: TYPE_COLORS[selectedActivity.type] }}>
                {TYPE_ICONS[selectedActivity.type] || "🎯"}
              </div>
              <div>
                <h2>{selectedActivity.name}</h2>
                <p className={styles.modalLocationSub}>{selectedActivity.city_name}, {selectedActivity.city_state || "India"}</p>
              </div>
            </div>

            <div className={styles.modalBody}>
              {/* Info grid */}
              <div className={styles.modalStatsRow}>
                <div className={styles.modalStatCard}>
                  <span className={styles.statIcon}>⏳</span>
                  <div>
                    <span className={styles.statLabel}>Duration</span>
                    <span className={styles.statVal}>{selectedActivity.duration_hours} Hours</span>
                  </div>
                </div>
                <div className={styles.modalStatCard}>
                  <span className={styles.statIcon}>🎟️</span>
                  <div>
                    <span className={styles.statLabel}>Est. Price</span>
                    <span className={styles.statVal}>₹{selectedActivity.cost}</span>
                  </div>
                </div>
                <div className={styles.modalStatCard}>
                  <span className={styles.statIcon}>⚡</span>
                  <div>
                    <span className={styles.statLabel}>Adventure Level</span>
                    <span className={styles.statVal}>{ACTIVITY_TIPS[selectedActivity.name]?.adventureLevel || "Medium"}</span>
                  </div>
                </div>
              </div>

              {/* Overview */}
              <div className={styles.sectionBlock}>
                <h3>📜 Experience Description</h3>
                <p>{selectedActivity.description || "A wonderful local experience curated to showcase authentic flavors, historic insights, and adventurous thrills."}</p>
              </div>

              {/* What to Expect */}
              <div className={styles.sectionBlock}>
                <h3>🤩 What to Expect</h3>
                <p>
                  {ACTIVITY_TIPS[selectedActivity.name]?.expect || 
                   "Expect a fully guided activity. Learn from friendly local coordinators, take gorgeous travel photos, and dive deep into regional Indian history."}
                </p>
              </div>

              {/* What to Wear/Carry */}
              <div className={styles.sectionBlock} style={{ background: "rgba(108, 99, 255, 0.05)", border: "1px solid rgba(108, 99, 255, 0.15)", borderRadius: "16px", padding: "1.25rem" }}>
                <h3 style={{ color: "var(--primary-light)", marginBottom: "0.5rem" }}>🎒 Packing & Preparation Checklist</h3>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
                  <strong>Carry/Wear:</strong> {ACTIVITY_TIPS[selectedActivity.name]?.gear || "Comfortable walking shoes, general travel outfits, pocket cash, and a water bottle."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
