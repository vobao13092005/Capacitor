import type { GeoNote } from "../lib/storage";

export default function NoteList({
  notes, onNavigate, onDelete
}:{
  notes: GeoNote[];
  onNavigate: (n: GeoNote) => void;
  onDelete: (id: string) => void;
}) {
  if (!notes.length) return <p>Chưa có ghi chú nào.</p>;

  return (
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
      {notes.map(n => (
        <li key={n.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 10 }}>
          <b>{n.title}</b>
          <div style={{ fontSize: 12, opacity: .7 }}>
            {new Date(n.createdAt).toLocaleString()} — ({n.lat.toFixed(5)}, {n.lng.toFixed(5)})
          </div>
          {n.description && <div style={{ marginTop: 4 }}>{n.description}</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={() => onNavigate(n)}>Mở trên Maps</button>
            <button onClick={() => onDelete(n.id)} style={{ background: "#ffe6e6" }}>Xoá</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
