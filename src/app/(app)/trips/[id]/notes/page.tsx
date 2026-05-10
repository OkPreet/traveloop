'use client';

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface Note { id: string; content: string; day_number: number | null; created_at: string; updated_at: string; }

export default function NotesPage() {
  const { id } = useParams() as { id: string };
  const [notes, setNotes] = useState<Note[]>([]);
  const [content, setContent] = useState("");
  const [dayNum, setDayNum] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");

  const fetchNotes = useCallback(async () => {
    const res = await fetch(`/api/notes?tripId=${id}`);
    const data = await res.json();
    setNotes(data.notes || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchNotes(); }, [fetchNotes]);

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripId: id, content, dayNumber: dayNum ? parseInt(dayNum) : null }),
    });
    const data = await res.json();
    if (data.note) setNotes((prev) => [data.note, ...prev]);
    setContent(""); setDayNum(""); setAdding(false);
  };

  const saveEdit = async (noteId: string) => {
    const res = await fetch("/api/notes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ noteId, content: editContent }),
    });
    const data = await res.json();
    setNotes((prev) => prev.map((n) => n.id === noteId ? data.note : n));
    setEditId(null);
  };

  const deleteNote = async (noteId: string) => {
    if (!confirm("Delete this note?")) return;
    await fetch("/api/notes", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noteId }) });
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  if (loading) return <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading...</div>;

  return (
    <div className="fade-in">
      <div className="page-header">
        <div><h1 className="page-title">📝 Trip Notes & Journal</h1><p className="page-subtitle">{notes.length} note{notes.length !== 1 ? "s" : ""}</p></div>
        <Link href={`/trips/${id}`} className="btn btn-secondary">← Back to Trip</Link>
      </div>

      <div className="card mb-2">
        <h3 style={{ fontWeight: 700, marginBottom: "1rem" }}>New Note</h3>
        <form onSubmit={addNote} style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          <textarea id="note-content" className="form-textarea" placeholder="Write your note, observation, or journal entry..." value={content} onChange={(e) => setContent(e.target.value)} rows={4} required />
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <input id="note-day" type="number" className="form-input" placeholder="Day #" value={dayNum} onChange={(e) => setDayNum(e.target.value)} min="1" style={{ width: "100px" }} />
            <span className="text-sm text-muted">(optional — associate with a specific day)</span>
            <button id="note-add-btn" type="submit" className="btn btn-primary" disabled={adding || !content} style={{ marginLeft: "auto" }}>
              {adding ? "Saving..." : "+ Add Note"}
            </button>
          </div>
        </form>
      </div>

      {notes.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">📓</div><p className="empty-state-title">No notes yet</p><p className="empty-state-text">Jot down thoughts, tips, or journal entries for your trip.</p></div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          {notes.map((note) => (
            <div key={note.id} className="card" id={`note-${note.id}`}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem" }}>
                <div style={{ flex: 1 }}>
                  {note.day_number && <span className="badge badge-primary" style={{ marginBottom: "0.5rem" }}>Day {note.day_number}</span>}
                  {editId === note.id ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      <textarea className="form-textarea" value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={3} />
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button className="btn btn-primary btn-sm" onClick={() => saveEdit(note.id)} id={`save-note-${note.id}`}>Save</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditId(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <p style={{ color: "var(--text-secondary)", whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{note.content}</p>
                  )}
                  <p className="text-xs text-muted mt-1">{new Date(note.created_at).toLocaleString()}</p>
                </div>
                {editId !== note.id && (
                  <div style={{ display: "flex", gap: "0.375rem" }}>
                    <button className="btn btn-ghost btn-sm btn-icon" onClick={() => { setEditId(note.id); setEditContent(note.content); }} id={`edit-note-${note.id}`} title="Edit">✏</button>
                    <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteNote(note.id)} id={`del-note-${note.id}`} title="Delete">✕</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
