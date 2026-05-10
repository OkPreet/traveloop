'use client';

import { useState, useEffect, useCallback } from "react";
import styles from "./community.module.css";
import IndianFlag from "@/components/IndianFlag";

interface Post {
  id: string; title: string; content: string; user_name: string;
  city_name: string; likes_count: number; created_at: string;
}

interface SharedTrip {
  id: string; title: string; description: string; start_date: string; end_date: string;
  user_name: string; share_token: string; total_cost: number; stops_count: number; cities_list: string[];
}

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState<"feed" | "trips">("feed");
  const [posts, setPosts] = useState<Post[]>([]);
  const [trips, setTrips] = useState<SharedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create Post
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    if (activeTab === "feed") {
      const res = await fetch("/api/community");
      const data = await res.json();
      setPosts(data.posts || []);
    } else {
      const res = await fetch("/api/community/trips");
      const data = await res.json();
      setTrips(data.trips || []);
    }
    setLoading(false);
  }, [activeTab]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const addPost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosting(true);
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content }),
    });
    const data = await res.json();
    if (data.post) setPosts((prev) => [data.post, ...prev]);
    setTitle(""); setContent(""); setPosting(false);
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">👥 Community & Shared Itineraries</h1>
          <p className="page-subtitle">Discover where other travelers went, how much it costed, and read trip reviews</p>
        </div>
      </div>

      {/* Tabs */}
      <div className={styles.tabBar}>
        <button className={`${styles.tabBtn} ${activeTab === "feed" ? styles.tabBtnActive : ""}`} onClick={() => setActiveTab("feed")} id="tab-feed-btn">
          💬 Experience Feed
        </button>
        <button className={`${styles.tabBtn} ${activeTab === "trips" ? styles.tabBtnActive : ""}`} onClick={() => setActiveTab("trips")} id="tab-trips-btn" style={{ display: "inline-flex", alignItems: "center" }}>
          <IndianFlag size={18} /> Shared Indian Trips ({trips.length || 0})
        </button>
      </div>

      {activeTab === "feed" ? (
        <>
          {/* Post form */}
          <div className="card mb-2">
            <h3 style={{ fontWeight: 700, marginBottom: "1rem" }}>Share Your Travel Experience</h3>
            <form onSubmit={addPost} style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
              <input id="community-title" type="text" className="form-input" placeholder="Title — e.g. Beautiful sunrise at Taj Mahal!" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <textarea id="community-content" className="form-textarea" placeholder="Share your experience, tips, food recommendations..." value={content} onChange={(e) => setContent(e.target.value)} rows={3} required />
              <button id="community-post-btn" type="submit" className="btn btn-primary" disabled={posting || !title || !content} style={{ alignSelf: "flex-end" }}>
                {posting ? "Posting..." : "Post Experience →"}
              </button>
            </form>
          </div>

          {loading ? (
            <div>{[1,2,3].map((i) => <div key={i} className="skeleton mt-1" style={{ height: 100 }} />)}</div>
          ) : posts.length === 0 ? (
            <div className="empty-state"><p className="empty-state-title">No reviews shared yet</p></div>
          ) : (
            <div className={styles.postList}>
              {posts.map((post) => (
                <div key={post.id} className={`${styles.postRow} ${selected === post.id ? styles.postSelected : ""}`} id={`post-${post.id}`} onClick={() => setSelected(selected === post.id ? null : post.id)}>
                  <div className={styles.radioBtn}>
                    <div className={`${styles.radioInner} ${selected === post.id ? styles.radioActive : ""}`} />
                  </div>
                  <div className={styles.postContent}>
                    <div className={styles.postHeader}>
                      <h3 className={styles.postTitle}>{post.title}</h3>
                      <div className={styles.postMeta}>
                        {post.city_name && <span className="badge badge-primary">{post.city_name}</span>}
                        <span className="text-xs text-muted">by {post.user_name}</span>
                        <span className="text-xs text-muted">{new Date(post.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <p className={`${styles.postText} ${selected === post.id ? styles.postTextExpanded : ""}`}>{post.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* Shared Trips view */
        <div className={styles.tripGrid}>
          {loading ? (
            <div>{[1,2,3].map((i) => <div key={i} className="skeleton mt-1" style={{ height: 140 }} />)}</div>
          ) : trips.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">✈️</div>
              <p className="empty-state-title">No trips shared publicly yet</p>
              <p className="empty-state-text">Finalize your trip and share its token to have it listed here!</p>
            </div>
          ) : (
            trips.map((trip) => (
              <div key={trip.id} className={styles.tripCard} id={`shared-${trip.id}`}>
                <div className={styles.tripHeader}>
                  <div>
                    <h3 className={styles.tripTitle}>{trip.title}</h3>
                    <p className={styles.tripUser}>Shared by {trip.user_name}</p>
                  </div>
                  <div className={styles.tripCostBadge}>
                    ₹{trip.total_cost.toLocaleString("en-IN")}
                  </div>
                </div>

                <p className={styles.tripDesc}>{trip.description || "No description provided."}</p>

                <div className={styles.tripDestinations}>
                  <strong>Destinations: </strong>
                  {trip.cities_list.length > 0 ? trip.cities_list.join(" → ") : "India"}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem" }}>
                  <span className="text-xs text-muted">🗓 {trip.start_date || "Anytime"} · {trip.stops_count} Stop{trip.stops_count !== 1 ? "s" : ""}</span>
                  <a href={`/share/${trip.share_token}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                    👁 View Full Itinerary & Cost Breakdown
                  </a>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
